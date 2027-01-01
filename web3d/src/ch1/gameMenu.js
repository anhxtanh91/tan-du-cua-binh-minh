// Menu game kiểu Octopath (chuyển từ scripts/ui/game_menu.gd): Bản đồ · Nhật ký · Vật phẩm · Lưu game · Tuỳ chọn · Thoát.
import { opened } from '../ch2/quest.js';
import { quests, track, tracked } from './questLog.js';
import { FEED } from '../horse/data.js';
import { current, feed, stable } from '../horse/store.js';
import { BASE } from '../materials.js';
import { setVolume } from '../engine/audio.js';
import { GS, ITEMS } from './gameState.js';
import { SaveManager, CODEX, ITEM_NAMES } from './saveManager.js';
import { SHEET, STAGE, drawFish } from './fishMotion.js';
import { CATCH, FISH, RARITY, SKY_TEXT, caught, cm, hoursText, inBag, placesText, record } from './fishData.js';
import { CHART, DETAIL, chartAt, lookAt, lookAway } from '../map/chart.js';
import { mirror } from '../engine/mirror.js';
import { pad } from '../engine/gamepad.js';
import { MOBILE } from '../engine/touch.js';
import { LEVELS } from '../engine/quality.js';
import { padHelp } from '../engine/padLabels.js';

const TABS = [
  ['map', 'Bản đồ thế giới', 'Xem lục địa Aethelgard và nơi Kael đang đứng.'],
  ['journal', 'Nhật ký', 'Nhiệm vụ chính, nhiệm vụ phụ và Codex đã ghi lại. Chọn một nhiệm vụ để hiện nó ở góc màn hình.'],
  ['items', 'Vật phẩm', 'Thuốc, đồ dùng và vật phẩm quan trọng đang mang theo.'],
  ['fish', 'Sổ cá', 'Các loài đã câu được, nơi ở và giờ kiếm ăn của chúng.'],
  ['horses', 'Ngựa', 'Xem chỉ số, cho ăn, thành tích đua.'],
  ['save', 'Lưu game', 'Lưu hoặc tải lại hành trình.'],
  ['options', 'Tuỳ chọn', 'Âm lượng, màn hình và giao diện.'],
  ['quit', 'Thoát', 'Rời khỏi hành trình.'],
];
const CONFIRM = {
  load: 'Tải bản lưu? Tiến trình hiện tại chưa lưu sẽ mất.\nF: đồng ý · Esc: huỷ',
  title: 'Về màn mở đầu? Tiến trình chưa lưu sẽ mất.\nF: đồng ý · Esc: huỷ',
};
const OPEN_SEA = '#519faa', ZOOM = 720, CLOSEST = 96, CROWD = 1200, NOOK = 520, MAP = [480, 252], METRE = CHART.k * 2;      // phím M phóng tới đâu; lăn chuột gần nhất tới đâu (96 điểm là 120 m); rộng hơn CROWD thì giấu tên xóm, hang ổ, rộng hơn NOOK thì giấu tên nhà, khu phố; số điểm một mét
const LINE = MOBILE ? 15.25 : 11, SEEN = MOBILE ? 8 : 11;      // một dòng cao bao nhiêu, khung chứa mấy dòng; điện thoại thì dòng cao cho dễ chạm
const OPT_KEY = 'tan-du-cua-binh-minh/options';

/** Chỗ Kael trên bản đồ (map/chart.js); đang ở trong nhà thì chỉ vào giữa làng. */
/** Chỗ của Kael trên mặt đất; đang ở trong nhà thì tính là giữa làng. */
export const mapSpot = (host) => (host.OUTDOOR_ZONES.includes(host._cur_zone) ? host._player.position : { x: 0, z: 0 });
export function mapCoord(host) { const p = mapSpot(host); return chartAt(p.x, p.z); }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const css = /* css */`
#gm { position: absolute; inset: 0; background: #0d0905; box-shadow: 0 0 0 600px #0d0905; display: none; pointer-events: auto; }
#gm .r { position: absolute; }
#gm canvas { position: absolute; }
#gm img { position: absolute; image-rendering: pixelated; }
#gm .left { left: 0; top: 0; width: 126px; height: 270px; background: #0504036b; }
#gm .tab { position: absolute; left: 0; height: 18px; width: 126px; cursor: pointer; }
#gm .tab span { position: absolute; left: 20px; top: 2px; font-size: 9px; color: #dbccad; white-space: nowrap; }
#gm .tab.sel span { color: #f2d48c; }
#gm .line { position: absolute; background: #9e7538; }
#gm .right { left: 358px; top: 0; width: 122px; height: 270px; background: #0504038c; border-left: 1px solid #9e7538; }
#gm .card { left: 4px; top: 38px; width: 114px; height: 74px; background: #1a120ad9; border: 1px solid #9e7538; }
#gm .s7 { font-size: 7px; color: #dbccad; } #gm .s9 { font-size: 9px; color: #f2ebdb; }
#gm .pane { position: absolute; left: 130px; top: 22px; width: 224px; height: 224px; background: url(${BASE}ui/menu/parchment.png) 0 0 / 224px 224px; }
#gm .pane .title { position: absolute; left: 14px; top: 6px; font-size: 10px; color: #452914; font-weight: 600; }
#gm .rows { position: absolute; left: 10px; top: 26px; width: 204px; height: 122px; overflow: hidden; }
#gm .row { height: ${LINE}px; line-height: ${LINE}px; padding: 0 0 0 10px; display: flex; font-size: 8px; color: #452914; cursor: pointer; }
#gm .row .a { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } #gm .row .b { color: #80331a; padding-right: 2px; }
#gm .row .tag { width: 20px; margin: 1.5px 4px 1.5px 0; font-size: 6px; line-height: 8px; text-align: center; color: #fbe9bd; background: #80331a; border-radius: 1px; } #gm .row .tag.sub { background: #4d6b52; }
#gm .row.sel { background: #cc94384d; } #gm .row.off, #gm .row.off .b { color: #8c7861; }
#gm .cells { display: flex; flex-wrap: wrap; align-content: flex-start; } #gm .cell { position: relative; width: 20.4px; height: 13.5px; cursor: pointer; box-sizing: border-box; }
#gm .fishpic { display: inline-block; background: url(${BASE}hd2d/fish/fish.png); } #gm .cell .fishpic { position: absolute; left: .7px; top: 0; }
#gm .fishpic.no { filter: brightness(0); opacity: .3; } #gm .cell.sel { background: #cc943866; box-shadow: inset 0 0 0 .7px #80331a; }
#gm .detail.fish { padding-left: 70px; box-sizing: border-box; font-size: 7px; line-height: 1.24; } #gm .detail .fishpic { image-rendering: pixelated; position: absolute; left: 0; top: 4px; }
#gm .detail { position: absolute; left: 14px; top: 153px; width: 196px; height: 64px; overflow: hidden; font-size: 8px; line-height: 1.3; color: #6b4a2b; white-space: pre-line; }
#gm .foot { left: 0; top: 252px; width: 480px; height: 18px; background: #050403d9; border-top: 1px solid #9e7538; font-size: 8px; }
#gm .foot .d { position: absolute; left: 8px; top: 2px; color: #ebe0c7; white-space: nowrap; } #gm .foot .h { position: absolute; right: 6px; top: 2px; color: #f2d48c; white-space: nowrap; background: #050403; padding-left: 6px; }
`;
/** Khung menu, dùng lại cho bảng ở xưởng tàu (sea/yardPanel.js). */
export const menuCss = css;
const two = (n) => String(Math.floor(n)).padStart(2, '0');
const time = (s) => `${String(Math.floor(s / 3600)).padStart(3, '0')}:${two((s / 60) % 60)}:${two(s % 60)}`;

const fishPic = (f, w) => { const s = w / SHEET.w; return `<i class="fishpic${caught(f) ? '' : ' no'}" style="width:${w}px;height:${SHEET.h * s}px;background-size:${SHEET.w * SHEET.cols * s}px auto;background-position:${-(f.i % SHEET.cols) * w}px ${-Math.floor(f.i / SHEET.cols) * SHEET.h * s}px"></i>`; };
/** Lời ghi trong sổ cá; loài chưa câu được vẫn cho biết chỗ, giờ và trời để đi tìm. */
function fishNote(f) {
  const n = caught(f);
  if (f.trash) return n ? `${f.name}\n${f.note}\nĐã vớt: ${n}  ·  1 vàng` : '???\nRác vướng lưỡi câu, chỗ nào có nước cũng gặp.';
  return `${n ? f.name : '???'}  ·  ${RARITY[f.rare]}\nỞ: ${placesText(f)}\nGiờ: ${hoursText(f)}${f.sky ? '\n' + SKY_TEXT[f.sky] : ''}` + (n ? `\nĐã câu: ${n}  ·  Dài nhất ${record(f) ? cm(record(f)) : 'chưa đo'}  ·  ${f.price} vàng` : '');
}

export class GameMenu {
  visible = false; tab = 0; focus = 'tabs'; row = 0; rows = []; confirm = ''; zoom = false; t = 0;
  view = { cx: 0, cy: 0, sw: ZOOM };      // khung nhìn khi phóng to: tâm và bề rộng, tính bằng điểm của tấm bản đồ
  moved = false;      // người chơi đã kéo khung nhìn đi chỗ khác; chưa kéo thì phóng luôn lấy chỗ Kael đứng làm tâm
  /** actions: {reload(), title()} — cảnh tự chuyển màn. */
  constructor(hud, actions) {
    this.hud = hud;
    this.host = hud.host;
    this.actions = actions;
    if (!document.getElementById('gm-css')) { const st = document.createElement('style'); st.id = 'gm-css'; st.textContent = css; document.head.appendChild(st); }
    const U = BASE + 'ui/menu/', el = this.el = document.createElement('div');
    el.id = 'gm';
    const bar = (k, n, c, y) => `<div class="r s7 ol" style="left:8px;top:${y - 3}px">${n}</div><div class="r" style="left:24px;top:${y + 4}px;width:90px;height:3px;background:#000b"><div data-b="${k}" style="height:3px;background:${c}"></div></div><div class="r s7 ol" data-v="${k}" style="right:6px;top:${y - 5}px;color:#f2ebdb"></div>`;
    el.innerHTML = `
      <canvas class="map"></canvas>
      <div class="r" style="inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%, #0000 30%, #0f0803bf 100%)"></div>
      <canvas class="qmk" style="position:absolute;pointer-events:none"></canvas>
      <img class="pin" src="${U}pin.png"><div class="r pinl ol" style="font-size:8px;color:#ffebcc">Kael</div>
      <div class="r left"><div class="r ol" style="left:10px;top:3px;font-size:11px;color:#f2d48c">Menu</div><div class="line" style="left:6px;top:19px;width:110px;height:1px"></div>
        ${TABS.map((t, i) => `<div class="tab" data-i="${i}" style="top:${26 + i * 21}px"><img src="${U}tab.png"><span class="ol">${t[1]}</span></div>`).join('')}<img class="hand" src="${U}hand.png"></div>
      <div class="r right"><img src="${U}hourglass.png" style="left:10px;top:6px"><div class="r s9 ol time" style="left:22px;top:3px"></div><img src="${U}coin.png" style="left:9px;top:19px"><div class="r s9 ol gold" style="left:22px;top:16px;white-space:nowrap"></div>
        <div class="line" style="left:6px;top:33px;width:110px;height:1px"></div><div class="r card"></div>
        <img src="${BASE}portraits/kael_face.png" style="left:7px;top:41px;width:32px;height:32px;object-fit:contain;border:1px solid #f2d48c;image-rendering:auto">
        <div class="r ol name" style="left:43px;top:40px;font-size:10px;color:#f2d48c"></div><div class="r s7 ol sub" style="left:43px;top:53px;white-space:pre;line-height:8px"></div>
        ${bar('hp', 'HP', '#5cc75c', 76)}${bar('st', 'ST', '#5c9ef2', 87)}${bar('mr', 'MR', '#a861db', 98)}<div class="r s7 ol region" style="left:6px;top:116px;width:112px;white-space:pre-line"></div></div>
      <div class="pane">${[[0, 0, 1, 1], [224, 0, -1, 1], [0, 224, 1, -1], [224, 224, -1, -1]].map(([x, y, a, b]) => `<img src="${U}corner.png" style="left:${x}px;top:${y}px;transform-origin:0 0;transform:scale(${a},${b})">`).join('')}
        <div class="title"></div><div class="line" style="left:12px;top:21px;width:200px;height:1px;opacity:.7"></div><div class="rows"></div><img class="rhand" src="${U}hand.png"><div class="line" style="left:12px;top:150px;width:200px;height:1px;opacity:.6"></div><div class="detail"></div></div>
      <div class="r foot"><div class="d ol"></div><div class="h ol"></div></div>`;
    hud.ui.root.insertBefore(el, hud.ui.el.fade);
    this.$ = (s) => el.querySelector(s);
    this.tabs = [...el.querySelectorAll('.tab')];
    this.tabs.forEach((d, i) => { if (!MOBILE) d.onmouseenter = () => { if (this.focus === 'tabs' && this.tab !== i) { this.tab = i; this.row = 0; this.show(); } }; d.onclick = () => { this.tab = i; if (TABS[i][0] === 'map') { this.focus = 'tabs'; this.show(); } else this.enter(); }; });
    el.oncontextmenu = (e) => { e.preventDefault(); this.back(); };
    for (const ev of ['mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation());
    this.mapMouse(el);
    this.opts = { volume: 80, fullscreen: false, minimap: true, rumble: true, quality: 0 };
    try { Object.assign(this.opts, JSON.parse(localStorage.getItem(OPT_KEY) || '{}'), { fullscreen: false }); } catch { /* thiếu quyền lưu: dùng mặc định */ }
    this.apply();
  }
  dispose() { this.el.remove(); }

  open(tab = 'map') {
    this.tab = Math.max(0, TABS.findIndex((t) => t[0] === tab));
    this.focus = tab === 'map' ? 'tabs' : 'pane';
    this.confirm = ''; this.zoom = false; this.row = 0; this.visible = true;
    this.el.style.display = 'block';
    this.show();
  }
  close() { lookAway(); this.visible = false; this.el.style.display = 'none'; this.hud.menu_closed(); }

  update(dt) {
    if (!this.visible) return;
    this.t += dt;
    if (this.zoom && TABS[this.tab][0] === 'map' && this.seen !== `${CHART.version},${DETAIL.n}`) this.drawMap(true);
    if (this.live?.c.isConnected) drawFish(this.live.cx, this.live.f, this.t - this.live.t);
    const bob = Math.sin(this.t * 6), hand = this.$('.hand'), rh = this.$('.rhand');
    hand.style.display = this.focus === 'tabs' ? '' : 'none';
    hand.style.transform = `translate(${4 + bob}px, ${30 + this.tab * 21}px)`;
    rh.style.display = this.focus === 'pane' && this.rows.length && !this.rows[0].cell ? '' : 'none';
    rh.style.transform = `translate(${3 + bob}px, ${27 + (LINE - 11) / 2 + (this.row - this.top) * LINE}px)`;
    this.$('.pin').style.transform = `scale(${1 + 0.08 * Math.sin(this.t * 4)})`;
  }

  // ------------------------------------------------------------ dữ liệu
  build() {
    const h = this.host, side = h._side, out = [], st = (k) => Number(SaveManager.g('ch01_side/' + k, 0)) || 0;
    switch (TABS[this.tab][0]) {
      case 'journal': {
        const list = quests(h), on = tracked(h, list).name;
        for (const q of list) {
          const here = q.name === on && !q.done;
          out.push({ text: q.name, tag: q.main ? 'chính' : 'phụ', right: q.done ? 'xong' : here ? '▸ ở góc' : 'đang làm', desc: q.desc, detail: q.text, hint: q.done || here ? '' : 'F: Hiện ở góc', cb: q.done || here ? null : () => { track(q.name); h._sync_hud(); } });
        }
        for (const id of SaveManager.g('codex_entries', [])) { const [type, name, text] = CODEX[id] || ['LORE', id, '']; out.push({ text: '◆ ' + name, desc: 'Codex · ' + type, detail: text }); }
        break;
      }
      case 'items': {
        for (const k of Object.keys(ITEMS)) { const n = GS.items[k]; if (n > 0) out.push({ text: ITEMS[k].name, right: '×' + n, desc: 'Đồ dùng' + (k === 'potion' ? ' · F: dùng' : ''), detail: ITEMS[k].desc, cb: k === 'potion' ? () => side.use_item(1) : null }); }
        for (const f of CATCH) { const n = inBag(f); if (n > 0) out.push({ text: f.name, right: '×' + n, desc: f.trash ? 'Rác câu được' : 'Cá trong giỏ', detail: `Haldor mua với giá ${f.price} vàng mỗi ${f.trash ? 'món' : 'con'}.`, fish: f }); }
        for (const [k, f] of Object.entries(FEED)) if (feed(k)) out.push({ text: f.name, right: '×' + feed(k), desc: 'Đồ ăn cho ngựa', detail: `Thân thiết +${f.bond} khi cho ngựa ăn (mục Ngựa). Chìa ra thì ngựa hoang bớt sợ.` });
        if (st('honey')) out.push({ text: 'Lọ Mật Đen', right: '×' + st('honey'), desc: 'Phím 3 khi chơi', detail: 'Hồi 60% thể lực trong 5 giây. Giảm 10% HP tối đa trong cùng thời gian.' });
        if (st('medium')) out.push({ text: 'Bình Máu vừa', right: '×' + st('medium'), desc: 'Phím 4 khi chơi', detail: 'Hồi 60 HP.' });
        if (st('salve')) out.push({ text: 'Thuốc Mỡ Tử Thi', right: '×' + st('salve'), desc: 'Đồ dùng · F: dùng', detail: 'Hồi đầy máu nhưng tăng 2% Mục rữa.', cb: () => side.use_item(2) });
        for (const id of SaveManager.data.inventory || []) { const n = String(ITEM_NAMES[id] ?? id); out.push({ text: n.split(' (')[0], desc: 'Vật phẩm quan trọng', detail: n }); }
        break;
      }
      case 'fish':
        for (const f of CATCH) out.push({ fish: f, cell: true, desc: caught(f) ? f.name : 'Chưa câu được', detail: fishNote(f) });
        break;
      case 'horses':
        out.push({ text: stable().length ? `Xem ngựa (${stable().length} con)` : 'Xem ngựa', desc: 'F: mở', detail: current() ? `Đang dùng ${current().name}. Ngoài trời ấn R để gọi ngựa tới, đổi con khác thì tới khu chuồng.` : 'Chưa có ngựa. Ngựa hoang gặm cỏ ngoài các đồng cỏ.', cb: () => { this.close(); this.host.horses.open(); } });
        break;
      case 'save': {
        const no = this.cannotSave();
        out.push({ text: 'Lưu vào Bản lưu 1', enabled: !no, desc: no || 'Ghi đè bản lưu', detail: this.slot(), cb: () => this.save() });
        out.push({ text: 'Tải Bản lưu 1', enabled: SaveManager.has_save(), desc: 'Quay lại lần lưu gần nhất', detail: this.slot(), cb: () => { this.confirm = 'load'; } });
        break;
      }
      case 'options': {
        this.opts.fullscreen = !!document.fullscreenElement;
        const o = this.opts, tog = (k) => () => { o[k] = !o[k]; if (k === 'fullscreen') this.fullscreen(o[k]); this.apply(); };
        out.push({ text: 'Âm lượng', right: o.volume + '%', desc: MOBILE ? '◄ ►: chỉnh' : 'A / D: chỉnh', detail: 'Âm lượng chung của nhạc và tiếng động.', adjust: (d) => { o.volume = Math.min(100, Math.max(0, o.volume + d * 10)); this.apply(); } });
        if (!document.documentElement.requestFullscreen) out.push({ text: 'Toàn màn hình', desc: 'Thêm game vào màn hình chính', detail: 'Trình duyệt này không cho game tự mở toàn màn hình. Trên iPhone: bấm Chia sẻ, chọn Thêm vào MH chính rồi mở game từ đó. Bản lưu cũ có thể không theo sang.' });
        else out.push({ text: 'Toàn màn hình', right: o.fullscreen ? 'Bật' : 'Tắt', desc: 'F: bật / tắt', detail: 'Phóng trò chơi ra toàn màn hình.', cb: tog('fullscreen'), adjust: tog('fullscreen') });
        out.push({ text: 'Bản đồ nhỏ', right: o.minimap ? 'Bật' : 'Tắt', desc: 'F: bật / tắt', detail: 'Hiện bản đồ tròn ở góc màn hình khi chơi.', cb: tog('minimap'), adjust: tog('minimap') });
        if (MOBILE) out.push({ text: 'Đồ hoạ', right: LEVELS[o.quality], desc: '◄ ►: đổi', detail: 'Tự động: máy chậm thì game tự giảm độ nét để chạy mượt hơn.', cb: () => this.setQuality(1), adjust: (d) => this.setQuality(d) });
        out.push({ text: MOBILE ? 'Rung' : 'Rung tay cầm', right: o.rumble ? 'Bật' : 'Tắt', desc: 'F: bật / tắt', detail: `${MOBILE ? 'Điện thoại' : 'Tay cầm'} rung khi trúng đòn, khi mặt đất rung.`, cb: tog('rumble'), adjust: tog('rumble') });
        out.push({ text: 'Các nút tay cầm', desc: 'Cắm tay cầm, bấm một nút là dùng được', detail: padHelp() });
        break;
      }
      case 'quit':
        out.push({ text: 'Tiếp tục hành trình', desc: 'Đóng menu', detail: 'Quay lại trò chơi.', cb: () => this.close() });
        out.push({ text: 'Về màn mở đầu', desc: 'Tháp Nhật Thực', detail: 'Chơi lại đoạn mở đầu. Tiến trình chưa lưu sẽ mất.', cb: () => { this.confirm = 'title'; } });
        out.push({ text: 'Thoát trò chơi', enabled: false, desc: 'Đóng thẻ trình duyệt để thoát', detail: 'Tiến trình chưa lưu sẽ mất.' });
        break;
      default:
    }
    return out;
  }
  cannotSave() {
    if (this.host._cinematic_lock) return 'Không lưu được lúc này';
    if (['LOCKED', ''].includes(SaveManager.quest('MQ_01_ROTTING_PRAYER'))) return 'Hãy ra khỏi phòng trước khi lưu';
    if (this.host._cur_zone === 'crypt') return 'Không lưu được trong hầm mộ';
    return '';
  }
  slot() {
    const d = SaveManager.peek();
    if (!d) return 'Bản lưu 1: trống.';
    const h = d.hd2d || {}, m = h.minutes ?? 360;
    return `Bản lưu 1 · ${h.saved_at || ''}\n${h.region || 'Làng Peacehaven'} · Ngày ${h.day ?? 1} · ${two((m / 60) % 24)}:${two(m % 60)}\nThời gian chơi ${time(d.play_time || 0)}`;
  }
  save() {
    this.host.menu_save_state();
    const n = new Date();
    SaveManager.s('hd2d/saved_at', `${two(n.getDate())}/${two(n.getMonth() + 1)}/${n.getFullYear()} ${two(n.getHours())}:${two(n.getMinutes())}`);
    SaveManager.s('hd2d/region', this.host.menu_region());
    SaveManager.save_game();
    this.hud.toast('Đã lưu hành trình.');
  }

  // ------------------------------------------------------------ hiển thị
  show() {
    const id = TABS[this.tab][0], h = this.host, $ = this.$;
    this.tabs.forEach((d, i) => { d.classList.toggle('sel', i === this.tab); d.firstChild.src = `${BASE}ui/menu/tab${i === this.tab ? '_sel' : ''}.png`; });
    $('.pane').style.display = id === 'map' ? 'none' : '';
    $('.time').textContent = time(SaveManager.data.play_time || 0);
    $('.gold').textContent = `${SaveManager.gold()}  Vàng`;
    $('.name').textContent = SaveManager.g('kael_status/assumed_name', '???');
    $('.sub').textContent = `Chương ${opened() ? 2 : 1}\nNgày ${GS.day} · ${two((h._minutes / 60) % 24)}:${two(h._minutes % 60)}`;
    const rot = SaveManager.g('kael_status/rot_corruption', 10);
    for (const [k, f, t] of [['hp', h._p_hp / h._p_max_hp, `${Math.ceil(h._p_hp)}/${Math.floor(h._p_max_hp)}`], ['st', h._p_st / h._p_max_st, `${Math.ceil(h._p_st)}/${h._p_max_st}`], ['mr', rot / 100, `${Math.floor(rot)}%`]]) {
      $(`[data-b=${k}]`).style.width = `${Math.min(1, Math.max(0, f)) * 100}%`;
      $(`[data-v=${k}]`).textContent = t;
    }
    $('.region').textContent = 'Đang ở:\n' + h.menu_region();
    this.drawMap(id === 'map');
    $('.title').textContent = TABS[this.tab][1] + (id === 'fish' ? ` · ${FISH.filter(caught).length}/${FISH.length} loài` : '');
    this.rows = this.build();
    this.row = Math.min(this.row, Math.max(0, this.rows.length - 1));
    const box = $('.rows');
    box.innerHTML = this.rows.length ? '' : '<div class="row">(Chưa có gì)</div>';
    box.classList.toggle('cells', id === 'fish');
    this.rows.forEach((r, i) => {
      const d = document.createElement('div');
      if (r.cell) { d.className = 'cell'; d.innerHTML = fishPic(r.fish, 19); } else {
        d.className = 'row' + (r.enabled === false ? ' off' : '');
        d.innerHTML = '<span class="a"></span><span class="b"></span>';
        d.firstChild.textContent = r.text;
        if (r.tag) d.insertAdjacentHTML('afterbegin', `<span class="tag ${r.tag === 'phụ' ? 'sub' : ''}">${r.tag}</span>`);
        d.lastChild.textContent = r.right || '';
      }
      if (!MOBILE) d.onmouseenter = () => { if (this.focus === 'pane' && this.row !== i) { this.row = i; this.sel(); } };
      d.onclick = () => {
        if (this.confirm) return;
        const look = MOBILE && !(this.focus === 'pane' && this.row === i);      // điện thoại không có rê chuột: chạm lần đầu để đọc, chạm lần nữa mới dùng
        this.focus = 'pane'; this.row = i; this.sel(); if (!look) this.activate();
      };
      box.appendChild(d);
    });
    this.sel();
  }
  sel() {
    const id = TABS[this.tab][0], r = this.rows[this.row], pane = this.focus === 'pane' && r, set = (d, t, h) => { if (t !== null) this.$('.detail').textContent = t; this.$('.foot .d').textContent = d; this.$('.foot .h').textContent = h; };
    // danh sách dài hơn khung thì cuộn theo dòng đang chọn
    const grid = !!this.rows[0]?.cell;
    this.top = grid ? 0 : Math.max(0, Math.min(this.row - (SEEN >> 1), this.rows.length - SEEN));
    this.$('.rows').scrollTop = this.top * LINE;
    if (this.rows.length) [...this.$('.rows').children].forEach((d, i) => d.classList.toggle('sel', !!pane && i === this.row));
    this.$('.detail').classList.toggle('fish', !!(pane && r.fish));
    if (this.confirm) return set('Xác nhận', CONFIRM[this.confirm], 'F: Đồng ý   Esc: Huỷ');
    if (id === 'map') return set('Bạn đang ở: ' + this.host.menu_region(), null, this.zoom ? 'Lăn chuột • Phóng Kéo, WASD • Dời M • Toàn cảnh Esc • Đóng' : 'Lăn chuột, M • Phóng to Esc • Đóng');
    if (pane && r.fish) { set(r.desc, r.detail, (grid ? 'WASD: Chọn   ' : '') + 'Esc: Quay lại'); this.picture(r.fish); return; }
    if (pane) return set(r.desc || '', r.detail || '', (r.adjust ? 'A/D: Chỉnh   ' : '') + (r.cb ? (r.hint || 'F: Chọn') + '   ' : '') + 'Esc: Quay lại');
    return set(TABS[this.tab][2], TABS[this.tab][2], 'W/S: Chọn   F: Mở   Esc: Đóng');
  }

  /** Hình lớn trong sổ cá: loài đã câu được thì quẫy theo kiểu của nó. */
  picture(f) {
    this.live = null;
    if (!caught(f)) { this.$('.detail').insertAdjacentHTML('afterbegin', fishPic(f, 160 / 3)); return; }
    const c = Object.assign(document.createElement('canvas'), { className: 'fishpic', width: STAGE.w, height: STAGE.h });
    c.style.cssText = `background:none;width:${(STAGE.w * 2) / 3}px;height:${(STAGE.h * 2) / 3}px;left:${-((STAGE.w - SHEET.w) / 3)}px;top:${4 - (STAGE.h - SHEET.h) / 3}px`;
    this.$('.detail').prepend(c);
    this.live = { f, c, cx: c.getContext('2d'), t: this.t };
  }

  /** Vẽ phần [x, y, sw, sh] của bản đồ kèm tên các vùng. */
  chart(cv, x, y, sw, sh, zoom) {
    const g = cv.getContext('2d'), k = cv.width / sw;
    g.imageSmoothingQuality = 'high'; g.fillStyle = OPEN_SEA; g.fillRect(0, 0, cv.width, cv.height);      // Kael đứng gần mép thì phần ngoài bản đồ là biển
    g.drawImage(CHART.img, x, y, sw, sh, 0, 0, cv.width, cv.height);
    if (zoom && DETAIL.img) {
      const D = DETAIL, p = chartAt(mirror.k < 0 ? D.x + D.w : D.x - D.w, D.z - D.h), box = [(p.x - x) * k, (p.y - y) * k, D.w * 2 * METRE * k, D.h * 2 * METRE * k];
      g.drawImage(D.img, ...box);
      if (D.roads) { g.globalAlpha = 0.6; g.drawImage(D.roads, ...box); g.globalAlpha = 1; }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // nơi lớn ghi trước; tên nhỏ nào đè lên tên đã ghi thì thôi, phóng gần thêm sẽ hiện
    const put = [], most = !zoom ? 0 : sw > CROWD ? 0 : sw > NOOK ? 1 : 2;
    for (const [t, a, b, s, tier] of [...CHART.labels].sort((p, q) => p[4] - q[4])) {
      if (tier > most || a < x || b < y || a > x + sw || b > y + sh) continue;
      const size = (zoom ? 34 : 25) * s;
      g.font = `600 ${size}px "Segoe UI","Noto Sans",sans-serif`; g.lineWidth = size * 0.26; g.strokeStyle = '#1c120a'; g.fillStyle = tier === 2 ? '#fff6df' : '#ffe9b0';
      // tên ở sát mép thì đẩy vào cho khỏi mất chữ
      const half = g.measureText(t).width / 2 + size * 0.3, u = Math.min(cv.width - half, Math.max(half, (a - x) * k)), v = Math.min(cv.height - size, Math.max(size, (b - y) * k));
      if (zoom && put.some((q) => Math.abs(q[0] - u) < q[2] + half && Math.abs(q[1] - v) < (q[3] + size) * 0.6)) continue;
      put.push([u, v, half, size]);
      g.strokeText(t, u, v); g.fillText(t, u, v);
    }
  }
  /** Dấu ? ! của những người đang có nhiệm vụ, đúng như trên đầu họ (map/questMarks.js). */
  marks(map, x, y, sw, zoom, on) {
    const cv = this.$('.qmk'), k = map.width / sw;
    cv.width = map.width; cv.height = map.height; Object.assign(cv.style, { left: map.style.left, top: map.style.top, width: map.style.width, height: map.style.height, zIndex: zoom ? 3 : 1, display: on ? '' : 'none' });
    const me = mapCoord(this.host);
    this.host.marks?.draw(cv.getContext('2d'), (q) => { const c = chartAt(q.x, q.z), u = (c.x - x) * k, v = (c.y - y) * k; return u < 0 || v < 0 || u > cv.width || v > cv.height ? null : [u, v]; }, zoom ? 2.5 : 1.75, [(me.x - x) * k, (me.y - y) * k]);
  }
  drawMap(on) {
    const cv = this.$('.map'), zoom = on && this.zoom, c = mapCoord(this.host), V = this.view, sw = zoom ? V.sw : CHART.w, sh = zoom ? (sw * MAP[1]) / MAP[0] : CHART.h;
    if (zoom && !this.moved) { V.cx = c.x; V.cy = c.y; }
    if (zoom) { V.cx = clamp(V.cx, 0, CHART.w); V.cy = clamp(V.cy, 0, CHART.h); }
    const x = zoom ? V.cx - sw / 2 : 0, y = zoom ? V.cy - sh / 2 : 0;
    this.seen = `${CHART.version},${DETAIL.n}`;
    const [px, py, w, h] = this.frame = zoom ? [0, 0, ...MAP] : [242 - (245 * CHART.w) / CHART.h / 2, 4, (245 * CHART.w) / CHART.h, 245];
    cv.width = w * 4; cv.height = h * 4;
    Object.assign(cv.style, { left: px + 'px', top: py + 'px', width: w + 'px', height: h + 'px', zIndex: zoom ? 2 : 0 });
    if (CHART.img) this.chart(cv, x, y, sw, sh, zoom);
    this.marks(cv, x, y, sw, zoom, on);
    const ax = px + ((c.x - x) * w) / sw, ay = py + ((c.y - y) * h) / sh, pin = this.$('.pin'), pl = this.$('.pinl');
    on = on && ax >= px && ay >= py && ax <= px + w && ay <= py + h;      // phóng vào chỗ khác thì không thấy Kael
    Object.assign(pin.style, { left: ax - 4 + 'px', top: ay - 12 + 'px', transformOrigin: '4px 12px', display: on ? '' : 'none', zIndex: zoom ? 3 : 1 });
    Object.assign(pl.style, { left: ax + 'px', top: ay - 1 + 'px', transform: 'translateX(-50%)', display: on ? '' : 'none', zIndex: zoom ? 3 : 1 });
  }

  /** Phóng bản đồ f lần, chỗ Kael đứng nằm giữa; đã kéo sang chỗ khác thì giữ tâm chỗ đang xem. Lăn vào từ toàn cảnh thì phóng to, lăn ra hết cỡ thì về toàn cảnh. */
  zoomBy(f) {
    const V = this.view, widest = Math.min(CHART.w, (CHART.h * MAP[0]) / MAP[1]), was = this.zoom ? V.sw : CHART.w, first = !this.zoom;
    if (!this.zoom && f > 1) return;
    if (this.zoom && f > 1 && V.sw >= widest - 1) { this.zoom = false; lookAway(); this.show(); return; }
    V.sw = clamp(was * f, CLOSEST, widest);
    if (first) this.moved = false;
    this.zoom = true;
    if (first) this.show(); else this.drawMap(true);
    this.look();
  }
  pan(dx, dy) { this.moved = true; this.view.cx += dx; this.view.cy += dy; this.drawMap(true); this.look(); }
  look() { const V = this.view; lookAt(V.cx, V.cy, V.sw / METRE); }
  /** Lăn chuột để phóng, giữ chuột trái để kéo; chỉ ở mục Bản đồ thế giới. */
  mapMouse(el) {
    const at = (e) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 480, y: ((e.clientY - r.top) / r.width) * 480 }; }, here = () => TABS[this.tab][0] === 'map' && !this.confirm;
    let grab = null;
    el.addEventListener('wheel', (e) => { if (!here()) return; e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 1.25 : 0.8); }, { passive: false });
    el.addEventListener('pointerdown', (e) => { if (e.button || !this.zoom || !here()) return; grab = at(e); el.style.cursor = 'grabbing'; try { el.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ } });
    el.addEventListener('pointermove', (e) => { if (!grab || !this.zoom) return; const p = at(e), k = this.view.sw / MAP[0]; this.pan((grab.x - p.x) * k, (grab.y - p.y) * k); grab = p; });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { grab = null; el.style.cursor = ''; });
  }
  /** Phím khi đang xem bản đồ: +, - phóng; đã phóng to thì WASD dời khung nhìn. */
  mapKey(k) {
    const d = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }[k];
    if (k === 'Equal' || k === 'NumpadAdd') this.zoomBy(0.8);
    else if (k === 'Minus' || k === 'NumpadSubtract') this.zoomBy(1.25);
    else if (d && this.zoom) this.pan(d[0] * this.view.sw * 0.08, d[1] * this.view.sw * 0.08);
    else return false;
    return true;
  }
  /** Phím M: phóng vào chỗ Kael đứng, bấm nữa thì về toàn cảnh. */
  toggleZoom() {
    this.zoom = !this.zoom;
    if (!this.zoom) { lookAway(); return; }
    const c = mapCoord(this.host); Object.assign(this.view, { cx: c.x, cy: c.y, sw: ZOOM }); this.moved = false;
    this.look();
  }

  // ------------------------------------------------------------ điều khiển; trả về true khi đã dùng phím
  key(e) {
    if (!this.visible) return false;
    const k = e.code, ok = ['KeyF', 'Enter', 'NumpadEnter', 'Space'].includes(k), esc = ['Escape', 'Backspace', 'KeyQ'].includes(k);
    if (this.confirm) {
      if (ok && !e.repeat) { const w = this.confirm; this.confirm = ''; this.visible = false; this.el.style.display = 'none'; this.actions[w](); } else if (esc) { this.confirm = ''; this.sel(); }
      return true;
    }
    if (this.focus === 'pane' && this.rows[0]?.cell) {   // sổ cá: đi theo bốn hướng trên lưới mười cột
      const step = { KeyW: -10, ArrowUp: -10, KeyS: 10, ArrowDown: 10, KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }[k], to = this.row + step;
      if (step) { if (step === -1 && this.row % 10 === 0) this.focus = 'tabs'; else if (this.rows[to] && !(step === 1 && to % 10 === 0)) this.row = to; this.sel(); return true; }
    }
    if (TABS[this.tab][0] === 'map' && this.mapKey(k)) return true;
    if (k === 'KeyW' || k === 'ArrowUp') this.move(-1);
    else if (k === 'KeyS' || k === 'ArrowDown') this.move(1);
    else if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(k)) {
      const d = k === 'KeyA' || k === 'ArrowLeft' ? -1 : 1, r = this.rows[this.row];
      if (this.focus === 'pane' && r?.adjust) { r.adjust(d); this.show(); } else if (this.focus === 'tabs' && d > 0) this.enter(); else if (this.focus === 'pane' && d < 0) { this.focus = 'tabs'; this.sel(); }
    } else if (e.repeat) return true;
    else if (ok) { if (this.focus === 'tabs') this.enter(); else this.activate(); } else if (esc) this.back();
    else if (k === 'KeyM') { if (this.tab === 0) this.toggleZoom(); this.tab = 0; this.focus = 'tabs'; this.show(); } else if (k === 'KeyC') { this.zoom = false; lookAway(); this.tab = 1; this.enter(); }
    return true;
  }
  back() { if (this.confirm) { this.confirm = ''; this.sel(); } else if (this.focus === 'pane') { this.focus = 'tabs'; this.sel(); } else this.close(); }
  move(d) {
    if (this.focus === 'tabs') { this.tab = (this.tab + d + TABS.length) % TABS.length; this.row = 0; this.show(); } else if (this.rows.length) { this.row = (this.row + d + this.rows.length) % this.rows.length; this.sel(); }
  }
  enter() { if (TABS[this.tab][0] === 'map') return; if (TABS[this.tab][0] === 'horses') { this.close(); this.host.horses.open(); return; } this.focus = 'pane'; this.row = 0; this.show(); }
  activate() {
    const r = this.rows[this.row];
    if (!r || r.enabled === false || !r.cb) return;
    r.cb();
    if (this.visible) this.show();
  }

  setQuality(d) { const n = LEVELS.length; this.opts.quality = (this.opts.quality + d + n) % n; this.apply(); }
  fullscreen(on) { try { (on ? document.documentElement.requestFullscreen() : document.exitFullscreen())?.catch?.(() => {}); } catch { /* trình duyệt không cho */ } }
  apply() {
    setVolume(this.opts.volume / 100);
    this.hud.minimap.visible = this.opts.minimap;
    pad.shake = this.opts.rumble;
    this.hud.ui.game?.quality.choose(this.opts.quality);
    try { localStorage.setItem(OPT_KEY, JSON.stringify(this.opts)); } catch { /* thiếu quyền lưu */ }
  }
}
