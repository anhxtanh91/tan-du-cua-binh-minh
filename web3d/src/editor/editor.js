// Chế độ xây dựng (F2): máy quay bay tự do, đặt / dời / xoay / xoá vật, đắp đào địa hình, đặt chỗ ra quái, lưu bản đồ.
import { roam } from '../map/gates.js';
import { SaveManager } from '../ch1/saveManager.js';
import * as THREE from 'three';
import { shared } from '../materials.js';
import { syncTree } from '../ch1/gd.js';
import { pack, unpack } from '../map/pack.js';
import { MOBS, baseMap, usable } from '../map/worldMap.js';
import { LAND } from '../map/frontier.js';
import { joinSea } from '../map/mouth.js';
import { MAX_PEAK } from '../map/peaks.js';
import { BEACH, FAR, SEA, shapeSea } from '../map/sea.js';
import { SKIES } from '../map/weather.js';
import { BARE, CELL, EDGE, REACH, SOILS, WATER, coat, cover, key, unkey } from '../map/terrain.js';
import { MAX_TIERS } from '../map/mesa.js';
import { MAKE, dropKey, hasKey, publish, setKey } from '../map/publish.js';
import { BASE } from '../materials.js';
import { FALL_W, fallReach, fallWidth, isFall, widen as widenFall } from '../map/falls.js';
import { CATALOG, SINK } from './catalog.js';
import { mirror } from '../engine/mirror.js';
import { drawChart } from '../map/chart.js';
import { NAMES, PLANS, moveTown, within } from '../map/towns.js';
import { growIsle, HALF_MAP, MID } from '../sea/islands.js';
import { ZONES } from '../map/zones.js';
import { label } from './label.js';
import { SpotMarks } from './spotMarks.js';
import { ZoneTab } from './zoneTab.js';
import { PEEP, flatten } from '../engine/bend.js';
import { HeightTab } from './heightTab.js';
import { TreeBrush } from './treeBrush.js';
import { dropThumbs, thumb } from './thumbs.js';

const CSS = `
.ed { position: fixed; inset: 0; z-index: 40; pointer-events: none; font: 14px/1.4 'Segoe UI','Noto Sans',Tahoma,sans-serif; color: #efe6d0; user-select: none; }
.ed button, .ed input, .ed select { font: inherit; color: inherit; }
.ed .side { position: absolute; left: 0; top: 0; bottom: 0; width: 292px; background: #17120ef2; border-right: 2px solid #6d5330; pointer-events: auto; display: flex; flex-direction: column; }
.ed .tabs { display: grid; grid-template-columns: repeat(4, 1fr); }
.ed .tabs button { background: #221a13; border: 0; border-bottom: 2px solid #6d5330; padding: 10px 1px; cursor: pointer; white-space: nowrap; font-size: 12.5px; }
.ed .tabs button.on { background: #4a3620; border-bottom-color: #e8b860; color: #ffe2a0; }
.ed .body { flex: 1; overflow-y: auto; padding: 10px 12px; scrollbar-color: #6d5330 #17120e; }
.ed .up { margin-bottom: 8px; } .ed .up .row { margin: 6px 0; } .ed .up input { width: 100%; box-sizing: border-box; background: #221a13; border: 1px solid #6d5330; padding: 6px 8px; user-select: text; }
.ed h4 { margin: 12px 0 6px; font-size: 14px; color: #e8b860; font-weight: 600; }
.ed h4:first-child { margin-top: 0; }
.ed .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ed .card { background: #2a2018; border: 2px solid #3d2f20; border-radius: 4px; padding: 3px 2px 4px; cursor: pointer; text-align: center; font-size: 12px; line-height: 1.2; }
.ed .card img { width: 74px; height: 74px; object-fit: contain; display: block; margin: 0 auto 2px; image-rendering: pixelated; }
.ed .card.on, .ed .row button.on { border-color: #e8b860; background: #4a3620; }
.ed label.sl select { grid-column: 2 / 4; background: #2a2018; color: inherit; border: 2px solid #3d2f20; border-radius: 4px; padding: 5px; font: inherit; }
.ed .row { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
.ed .row button { flex: 1 1 45%; background: #2a2018; border: 2px solid #3d2f20; border-radius: 4px; padding: 7px 6px; cursor: pointer; }
.ed button:hover { filter: brightness(1.25); }
.ed button:focus-visible, .ed input:focus-visible { outline: 2px solid #ffe2a0; }
.ed button:disabled { opacity: .4; cursor: default; filter: none; }
.ed label.sl { display: grid; grid-template-columns: 84px 1fr 44px; align-items: center; gap: 6px; margin: 6px 0; }
.ed input[type=range] { width: 100%; accent-color: #e8b860; }
.ed .foot { padding: 8px 12px 10px; border-top: 2px solid #6d5330; }
.ed .note { color: #b9ab8d; font-size: 13px; margin: 4px 0; }
.ed .bar { position: absolute; left: 304px; right: 12px; bottom: 10px; text-align: center; }
.ed .bar span { display: inline-block; background: #17120ee0; border-radius: 4px; padding: 6px 12px; }
.ed .msg { position: absolute; left: 304px; right: 12px; top: 14px; text-align: center; transition: opacity .4s; opacity: 0; }
.ed .msg span { display: inline-block; background: #4a3620f2; border: 2px solid #e8b860; border-radius: 4px; padding: 7px 14px; }
`;
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const BRUSHES = [
  ['mesa', 'Đắp mảng đồi'], ['cut', 'Bỏ một tầng'], ['river', 'Sông, suối'], ['lake', 'Hồ sâu'], ['sea', 'Biển có sóng'], ['tide', 'Nâng hạ mực nước'], ['fill', 'Xoá sông'], ['dry', 'Xoá biển'], ['mount', 'Núi đá'], ['sink', 'Hạ thấp núi'], ['reset', 'Trả đất cũ'],
];
const YARD = 'village|22|0|43|61';      // nghĩa trang (map/graveyard.js)
const HINT = {
  town: 'Đang dời thành phố: rê chuột tới bãi đất bằng rồi bấm để đặt, Esc để trả về chỗ cũ',
  fall: 'Trỏ vào vách đồi, vách núi hoặc bờ sông cao: thác tự ôm theo vách. Bấm để đặt, + − đổi bề rộng, Esc thôi đặt',
  slide: 'Trỏ vào sườn núi hoặc vách đồi: đất đá tự phủ theo sườn và đổ xuống chân. Bấm để đặt, R xoay, + − đổi cỡ, Esc thôi đặt',
  carry: 'Đang dời: rê chuột tới chỗ mới rồi bấm để thả, Esc để trả về chỗ cũ',
  pick: 'Giữ chuột vào thành phố rồi kéo để dời cả khối, muốn sửa từng nhà thì bấm nút Phá nhóm. Bấm vào vật để chọn, giữ và kéo để dời (hoặc bấm nút Dời, phím mũi tên để nhích). R xoay, + − đổi cỡ, PageUp / PageDown nâng hạ, Delete xoá, Ctrl+D nhân đôi',
  place: 'Bấm để đặt, đặt được nhiều lần. R xoay, + − đổi cỡ, Esc thôi đặt',
  land: 'Giữ chuột trái và kéo để tô đồi, núi, suối, đường. Chọn số tầng ở bảng bên, tô lên đồi có sẵn thì đồi đổi về đúng số tầng đó. [ ] đổi cỡ cọ',
  height: 'Giữ chuột trái và kéo để nâng, hạ mặt đất, cả nét là một bước quay lại. [ ] đổi cỡ cọ',
  trees: 'Giữ chuột trái và kéo để rải cây, cả nét là một bước quay lại. [ ] đổi cỡ cọ',
  zones: 'Giữ chuột vào chấm vàng rồi kéo để dời đường ranh, giữ vào giữa đoạn để thêm chấm, Delete để bớt chấm đang chọn',
  mobs: 'Bấm xuống đất để đặt chỗ ra quái. Bấm vào chỗ đã đặt để chọn, Delete để xoá',
};

/** Khung nước vẽ ngoài khơi trong F2: vùng lái tàu (sea/islands.js), nới thêm cho máy quay. Toạ độ bản đồ. */
const OUT = { x0: -MID.x - HALF_MAP - 60, z0: MID.z - HALF_MAP - 60, z1: MID.z + HALF_MAP + 90 };
const TOP = 3000;                            // máy quay của chế độ xây dựng lên cao tới đây: thấy trọn bản đồ
export class Editor {
  constructor(ch) {
    this.ch = ch;
    this.map = ch.map;
    this.on = false;
    this.tab = 'pick';
    this.brush = 'mesa'; this.soil = 1; this.size = 3; this.tiers = 1; this.peak = 14; this.water = WATER;
    this.mob = 'wolf'; this.count = 2; this.range = 4;
    this.yaw = 0; this.pitch = 0.72;
    this.pos = new THREE.Vector3();
    this.mouse = new THREE.Vector2();
    this.undoList = []; this.redoList = [];
    this.keys = new Set();
    this.rc = new THREE.Raycaster();
    this.spin = 0; this.scale = 1; this.vary = true;
    this.trees = new TreeBrush(this); this.height = new HeightTab(this); this.zone = new ZoneTab(this); this.spots = new SpotMarks(this);
    this.gate = 0;             // vật sắp đặt chỉ có mặt khi vùng này chưa mở; 0 là luôn có
    this.noGates = false;      // đang giấu các vật chặn đường để xem cảnh khi đường đã mở
  }

  // ------------------------------------------------------------ vào / ra
  enter() {
    if (this.on) return;
    const { ch } = this, c = ch.camera, H = ch.host, p = H._player.position;
    this.on = true;
    if (!this.el) this.buildUi();
    this.el.style.display = '';
    ch.g.ui.root.style.display = 'none';
    this.old = { fov: c.fov, near: c.near, far: c.far };
    if (!this.seen) { this.seen = true; this.pos.set(p.x, p.y + 11, p.z + 11); }
    c.fov = 45; c.updateProjectionMatrix();
    this.map.clearMobs(); this.hush();
    this.map.mow.reset();
    this.gizmos ??= this.buildGizmos();
    ch.scene.add(this.gizmos);
    this.map.showIsles(true); ch.gates.veil(); this.spots.sync();
    this.syncMarks();
    this.setTab(this.tab);
    const cv = ch.g.renderer.domElement;
    this.off = [];
    const listen = (t, ev, f, o) => { t.addEventListener(ev, f, o); this.off.push(() => t.removeEventListener(ev, f, o)); };
    listen(cv, 'mousedown', (e) => this.down(e));
    listen(window, 'mousemove', (e) => this.move(e));
    listen(window, 'mouseup', (e) => this.up(e));
    listen(cv, 'wheel', (e) => { e.preventDefault(); this.dolly(-e.deltaY * 0.012); }, { passive: false });
    listen(cv, 'mouseleave', () => { this.over = false; });
    listen(window, 'keyup', (e) => this.keys.delete(e.code));
    listen(window, 'blur', () => this.keys.clear());
    this.clock = H._minutes;
    this.setTime(this.clock);
    this.time.value = this.clock;
  }

  /** Cất người, ngựa, quái của lúc chơi: trong F2 ai đứng đâu là do spotMarks.js vẽ. Nhà xưởng thì vẫn thấy. */
  hush() {
    const { ch } = this, p = ch.host._player.position;
    ch.realm.update(0, p, false, true); ch.harbour.update(0, p, false, true); ch.horses.update(0, p, false, true);
    for (const a of [...ch.gates.people, ...ch.ch2.cast.map((c) => c.a), ...ch.ch3.cast.map((c) => c.a), ...ch.ch4.cast.map((c) => c.a), ...ch.crew.cast.map((c) => c.a)]) a.draw(0, false);
    ch.gates.pin.visible = ch.ch2.pin.visible = ch.ch3.pin.visible = ch.ch3.root.visible = ch.ch4.pin.visible = ch.ch4.root.visible = ch.crew.pin.visible = ch.crew.root.visible = ch.marks.root.visible = ch.gates.root.visible = ch.ch2.root.visible = false; ch.harbour.root.visible = true; ch.harbour.pin.visible = false;
  }
  /** here = true: Kael đứng ngay chỗ đang nhìn để chơi thử. */
  exit(here = false) {
    if (!this.on) return;
    const { ch, map } = this, H = ch.host, c = ch.camera;
    this.endDrag();
    this.dropTown();
    this.on = false;
    this.off.forEach((f) => f());
    this.keys.clear();
    this.select(null);
    this.setGhost(null);
    ch.scene.remove(this.gizmos);
    this.spots.clear(); map.showIsles(false); ch.marks.root.visible = ch.gates.root.visible = ch.ch2.root.visible = ch.ch3.root.visible = ch.ch4.root.visible = ch.crew.root.visible = true;
    this.el.style.display = 'none';
    ch.g.ui.root.style.display = '';
    Object.assign(c, this.old); c.updateProjectionMatrix();
    ch.g.keys.clear();
    map.rebuild();
    H._set_clock(this.clock);
    const P = H._player.position;
    let x = P.x, y = P.y, z = P.z;
    if (here) { const g = this.lookAt(); x = g.x; y = g.y; z = g.z; }
    const free = this.freeSpot(x, y, z);
    if (here) {
      const zone = map.zoneOf(free.x, free.z), o = H.ZONE_OFFSETS[zone];
      H._enter_zone(zone, new P.constructor(free.x - o.x, Math.max(free.y - o.y, 0.05), free.z - o.z), false);
    }
    P.x = free.x; P.y = free.y + 0.05; P.z = free.z;
    H._player.velocity = new P.constructor(0, 0, 0);
    map.spawnMobs();
    drawChart(ch);
    dropThumbs();
  }
  /** Chỗ trống gần nhất để Kael đứng (không kẹt trong vật vừa đặt hay dưới nước). */
  freeSpot(x, y, z) {
    const ph = this.ch.physics;
    for (let r = 0; r < 14; r += 0.4) for (let k = 0; k < (r ? 12 : 1); k++) {
      const a = (k / 12) * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, g = ph.groundAt(X, Z, y, 3);
      if (g === null || Math.abs(g - y) > 3) continue;
      ph.curY = g;
      if (![[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([i, j]) => ph.blocked({ x: X + i, y: Z + j }))) return { x: X, y: g, z: Z };
    }
    return { x, y, z };
  }
  dispose() { if (this.on) { this.off.forEach((f) => f()); this.on = false; } this.el?.remove(); dropThumbs(); }

  // ------------------------------------------------------------ giao diện
  buildUi() {
    if (!document.getElementById('ed-css')) { const s = h('style'); s.id = 'ed-css'; s.textContent = CSS; document.head.appendChild(s); }
    const el = this.el = h('div', 'ed'), side = h('div', 'side'), tabs = h('div', 'tabs');
    this.tabEl = {};
    for (const [id, name] of [['pick', 'Chọn'], ['place', 'Đặt vật'], ['land', 'Địa hình'], ['trees', 'Vẽ cây'], ['mobs', 'Quái'], ['zones', 'Vùng'], ['height', 'Cao độ']]) {
      const b = this.tabEl[id] = h('button', '', name);
      b.onclick = () => this.setTab(id);
      tabs.appendChild(b);
    }
    this.body = h('div', 'body');
    const foot = h('div', 'foot'), r1 = h('div', 'row'), r2 = h('div', 'row');
    const time = h('label', 'sl'); time.append('Giờ');
    this.time = h('input'); Object.assign(this.time, { type: 'range', min: 0, max: 1439, step: 10 });
    this.timeTxt = h('span'); time.append(this.time, this.timeTxt);
    this.time.oninput = () => this.setTime(+this.time.value);
    const sky = h('label', 'sl'); sky.append('Thời tiết');
    this.sky = h('select'); this.sky.title = 'Xem thử thời tiết; "Ngẫu nhiên" là khi chơi trời tự đổi';
    for (const [k, name] of Object.entries(SKIES)) { const o = h('option', '', name); o.value = k; this.sky.appendChild(o); }
    this.sky.onchange = () => { this.ch.weather.force(this.sky.value); this.sky.blur(); };
    sky.append(this.sky);
    const free = h('label', 'sl'); free.append('Mở mọi vùng');
    this.free = h('input'); Object.assign(this.free, { type: 'checkbox', checked: roam.on, title: 'Bỏ hết chỗ chặn đường theo cốt truyện để đi thử, chỉ trên trình duyệt này' });
    this.free.onchange = () => { roam.on = this.free.checked; this.free.blur(); this.say(roam.on ? 'Đã mở mọi vùng để đi thử' : 'Chặn đường theo cốt truyện như thường'); };
    free.append(this.free);
    const btn = (row, txt, f) => { const b = h('button', '', txt); b.onclick = () => { f(b); b.blur(); }; row.appendChild(b); return b; };
    this.bUndo = btn(r1, 'Quay lại', () => this.undo());
    this.bUndo.title = 'Bỏ thao tác vừa làm, bấm nhiều lần để lùi tiếp (Ctrl+Z)';
    this.bRedo = btn(r1, 'Làm lại', () => this.redo());
    this.bRedo.title = 'Làm lại thao tác vừa bỏ (Ctrl+Y)';
    btn(r1, 'Chơi thử ở đây', () => this.exit(true));
    btn(r1, 'Thoát (F2)', () => this.exit());
    btn(r2, 'Tải bản đồ về', () => this.download());
    btn(r2, 'Mở file bản đồ', () => this.file.click());
    btn(r2, 'Xoá hết thay đổi', (b) => {
      if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Xoá hết thay đổi'; this.clearAll(); return; }
      b.dataset.sure = '1'; b.textContent = 'Bấm lần nữa để xoá';
      setTimeout(() => { delete b.dataset.sure; b.textContent = 'Xoá hết thay đổi'; }, 3000);
    });
    this.file = h('input'); this.file.type = 'file'; this.file.accept = '.json'; this.file.style.display = 'none';
    this.file.onchange = async () => {
      const f = this.file.files[0]; this.file.value = '';
      if (!f) return;
      try { const d = JSON.parse(await f.text()); if (!usable(d)) throw 0; this.swap(unpack(d)); this.say('Đã mở bản đồ ' + f.name); } catch { this.say('File này không phải bản đồ của game, hoặc là bản quá cũ'); }
    };
    const r0 = h('div', 'row');
    btn(r0, 'Lưu (Ctrl+S)', () => this.saveNow()).classList.add('on');
    this.web = h('div', 'up'); this.upBox();
    this.saved = h('div', 'note', 'Tự lưu sau mỗi thay đổi, nhưng chỉ trên máy và trình duyệt này. Sang máy khác: bấm "Tải bản đồ về", chép file sang rồi bấm "Mở file bản đồ".');
    foot.append(time, sky, free, r0, this.web, r1, r2, this.file, this.saved);
    side.append(tabs, this.body, foot);
    const bar = h('div', 'bar'); this.hint = h('span'); bar.appendChild(this.hint);
    this.msg = h('div', 'msg'); this.msg.appendChild(h('span'));
    el.append(side, bar, this.msg);
    document.body.appendChild(el);
    this.buttons();
  }
  say(t) { this.msg.firstChild.textContent = t; this.msg.style.opacity = 1; clearTimeout(this.sayT); this.sayT = setTimeout(() => { this.msg.style.opacity = 0; }, 2600); }
  buttons() { const n = this.undoList.length; this.bUndo.textContent = n ? `Quay lại (${n})` : 'Quay lại'; this.bUndo.disabled = !this.undoList.length; this.bRedo.disabled = !this.redoList.length; }

  setTab(id) {
    this.dropTown();
    this.tab = id;
    for (const [k, b] of Object.entries(this.tabEl)) b.classList.toggle('on', k === id);
    if (id !== 'pick' && this.sel?.t !== 'mob') this.select(null);
    if (id !== 'place') this.setGhost(null);
    this.zone.show(id === 'zones');
    const b = this.body;
    b.replaceChildren();
    b.scrollTop = 0;
    if (id === 'pick') this.pickTab(b); else if (id === 'place') this.placeTab(b); else if (id === 'land') this.landTab(b); else if (id === 'trees') this.trees.tab(b); else if (id === 'zones') this.zone.tab(b); else if (id === 'height') this.height.tab(b); else this.mobTab(b);
    this.hint.textContent = HINT[id];
  }
  slider(host, name, min, max, step, get, set, unit = '') {
    const l = h('label', 'sl', name), i = h('input'), v = h('span');
    Object.assign(i, { type: 'range', min, max, step });
    i.value = get();
    const show = () => { v.textContent = String(Math.round(get() * 100) / 100).replace('.', ',') + unit; };
    i.oninput = () => { set(+i.value); show(); };
    show();
    l.append(i, v); host.appendChild(l);
    return () => { i.value = get(); show(); };
  }
  pickTab(b) {
    this.info = h('div');
    b.append(this.info, h('h4', '', 'Tìm nhanh trên bản đồ')); this.finder(b);
    const eye = h('div', 'row'), see = (t, get, set) => { const x = h('button', get() ? 'on' : '', t); x.onclick = () => { x.blur(); set(!get()); x.classList.toggle('on', get()); this.select(null); }; eye.appendChild(x); };
    see('Hiện vật chặn đường', () => !this.noGates, (v) => { this.noGates = !v; this.ch.gates.veil(); });
    see('Hiện người, chỗ nhiệm vụ', () => !this.spots.hide, (v) => { this.spots.hide = !v; });
    b.append(eye, h('h4', '', 'Phá nhóm thành phố'));
    this.towns = h('div'); b.appendChild(this.towns); this.townList();
    b.appendChild(h('h4', '', 'Máy quay'));
    for (const t of ['W A S D: bay ngang', 'Q: bay lên, E: hạ xuống', 'Giữ chuột phải: xoay nhìn', 'Con lăn: tiến, lùi', 'Shift: bay nhanh', 'Home: về góc nhìn như trong game']) b.appendChild(h('div', 'note', t));
    this.showSel();
  }
  /** Danh sách để bay thẳng tới và chọn luôn: đảo, vật chặn đường, người, chỗ nhiệm vụ. */
  finder(b) {
    const s = h('select'), l = h('label', 'sl', 'Bay tới'), all = [null], KIND = { cliff: 'Đảo vách đá', palm: 'Đảo cọ', rock: 'Rạn đá' }, first = h('option', '', 'chọn một chỗ…'); first.value = 0; s.append(first);
    const group = (name, list) => { if (!list.length) return; const g = h('optgroup'); g.label = name; for (const [t, o] of list) { const q = h('option', '', t); q.value = all.push(o) - 1; g.append(q); } s.append(g); };
    const { objects } = this.map, of = (f) => this.spots.list.filter(f).map((o) => [o.name, o]);
    group('Đảo ngoài khơi', objects.filter((o) => o.pre.isle).map((o, i) => [`${KIND[o.p.slice(4).split('|')[0]]} ${i + 1}`, o]));
    for (let n = 2; n <= 7; n++) group(`Chặn vùng ${n}: ${ZONES[n]}`, objects.filter((o) => o.n === n).map((o) => [this.nameOf({ t: 'obj', o }), o]));
    group('Cướp biển', of((o) => o.spot.sea)); group('Người và trùm', of((o) => o.spot.sheet)); group('Ngựa hoang, đồ nhiệm vụ, xưởng tàu', of((o) => !o.spot.sheet && !o.spot.sea));
    s.onchange = () => { const o = all[+s.value]; s.value = 0; s.blur(); if (o) this.flyTo(o); };
    l.append(s); b.append(l);
  }
  /** Bay tới vật o rồi chọn nó. */
  flyTo(o) {
    const d = o.pre.isle ? 95 : o.spot?.sea ? 60 : 17;
    this.yaw = 0; this.pitch = 0.72; this.pos.set(o.x - d * 0.15 * mirror.k, (o.y ?? 0) + d * 0.66, o.z + d * 0.75);
    if (o.n) this.noGates = false; if (o.spot) this.spots.hide = false;
    this.ch.gates.veil(); this.select({ t: 'obj', o });
  }
  /** Ô chọn: vật luôn có mặt, hay chỉ có mặt khi một vùng của cốt truyện chưa mở (tức là vật chặn đường). */
  gateBox(host, get, set) {
    const l = h('label', 'sl', 'Có mặt'), s = h('select'); s.title = 'Vật chặn đường chỉ có mặt khi vùng ấy chưa mở';
    for (let n = 0; n <= 7; n++) if (n !== 1) { const o = h('option', '', n ? `Khi chưa mở vùng ${n}: ${ZONES[n]}` : 'Luôn luôn'); o.value = n; s.append(o); }
    s.value = get(); s.onchange = () => { set(+s.value); s.blur(); };
    l.append(s); host.append(l);
  }
  /** Nút phá nhóm, gộp nhóm từng thành phố. */
  townList() {
    if (!this.towns) return;
    const row = h('div', 'row'), list = this.map.towns, btn = (t, on, f) => { const x = h('button', on ? 'on' : '', t); x.onclick = () => { x.blur(); f(); }; row.appendChild(x); };
    for (const t of list) btn(NAMES[t.id], t.loose, () => this.loosen(t.id, !t.loose));
    for (const t of list) if (t.edits?.length) btn(`Trả ${NAMES[t.id]} về ban đầu`, false, () => this.resetTown(t.id));
    this.towns.replaceChildren(row, h('div', 'note', 'Nút sáng: thành phố đã phá nhóm, bấm vào từng căn nhà, cây, khúc tường, đồ đạc để dời, xoay, nhân đôi, xoá. Bấm lần nữa để gộp lại thành một khối rồi kéo cả thành phố; chỗ đã sửa vẫn giữ nguyên.'));
  }
  loosen(id, on) {
    const t = this.map.towns.find((q) => q.id === id);
    this.select(null); this.hotTown = null;
    if (on) t.loose = 1; else delete t.loose;
    this.changed(); this.townList();
    this.say(on ? `Đã phá nhóm ${NAMES[id]}: bấm vào từng món để sửa` : `Đã gộp ${NAMES[id]} thành một khối`);
  }
  resetTown(id) {
    const t = this.map.towns.find((q) => q.id === id), old = t.edits, L = this.ch.towns.get(id).loose, put = (e) => { this.select(null); const q = this.map.towns.find((w) => w.id === id); if (e) q.edits = e; else delete q.edits; L.apply(e); this.townList(); };
    this.run({ do: () => put(null), undo: () => put(old) });
    this.say(`${NAMES[id]} đã về như ban đầu. Quay lại (Ctrl+Z) để lấy lại chỗ đã sửa`);
  }
  showSel() {
    if (!this.info || this.tab !== 'pick') return;
    this.info.replaceChildren();
    if (!this.sel) { this.info.append(h('h4', '', 'Chưa chọn vật nào'), h('div', 'note', 'Bấm vào nhà, cây, đá, đồ vật bất kỳ, kể cả đồ có sẵn trong làng.')); return; }
    const row = h('div', 'row'), btn = (t, f) => { const x = h('button', '', t); x.onclick = () => { f(); x.blur(); }; row.appendChild(x); };
    this.info.append(h('h4', '', 'Đang chọn: ' + this.nameOf(this.sel)));
    const { o } = this.sel;
    if (o?.spot) {
      this.info.append(h('div', 'note', `${o.spot.note[0].toUpperCase()}${o.spot.note.slice(1)}. Kéo để dời tới chỗ khác, nhiệm vụ và lời thoại đi theo.`), row);
      btn('Dời (G)', () => this.carry()); btn('Trả về chỗ cũ', () => this.tweak((q) => ({ x: q.spot.x, z: q.spot.z }))); btn('Bỏ chọn', () => this.select(null));
      return;
    }
    if (this.sel.t !== 'mob') this.angleBox(this.info);
    if (this.sel.t !== 'mob' && !o?.town && !o?.pre.isle && !(o ? o.pre.inst : this.sel.e.sprite)) this.gateBox(this.info, () => this.sel.o?.n ?? 0, (n) => this.tweak(() => ({ n })));
    this.info.append(row);
    if (this.sel.t !== 'mob') btn('Dời (G)', () => this.carry());
    btn('Nhân đôi', () => this.duplicate());
    btn('To hơn', () => this.grow(1)); btn('Nhỏ hơn', () => this.grow(-1));
    if (!o?.pre.isle) { btn('Nâng lên', () => this.lift(1)); btn('Hạ xuống', () => this.lift(-1)); }
    btn('Xoá', () => this.del()); btn('Bỏ chọn', () => this.select(null));
  }
  nameOf(s) {
    if (s.o?.town) return s.o.name;
    const id = s.t === 'obj' ? s.o.p : s.e.sprite ? 'spr:' + s.e.sprite.tex : s.e.ref;
    const all = CATALOG.flatMap(([, list]) => list), P = this.map.prefabs, e = id.includes('|') && !isFall(id) && !id.startsWith('rào:') ? P.find(id) : null;
    if (id.startsWith('đảo:')) return { cliff: 'Đảo vách đá', palm: 'Đảo cọ', rock: 'Rạn đá' }[id.slice(4).split('|')[0]];
    const hit = isFall(id) ? all.find(([, p]) => isFall(p)) : all.find(([, p]) => p === id) ?? (e && all.find(([, p]) => p.includes('|') && !p.includes(':') && P.find(p) === e));
    if (hit) return hit[0];
    return 'vật có sẵn';
  }
  placeTab(b) {
    this.cards = [];
    b.appendChild(h('h4', '', 'Thành phố'));
    const towns = h('div', 'row');
    for (const t of this.map.towns) { const x = h('button', '', 'Dời ' + NAMES[t.id]); x.onclick = () => { x.blur(); this.setGhost(null); this.townMove = { ...t }; this.hint.textContent = HINT.town; }; towns.appendChild(x); }
    const pass = h('button', SaveManager.has_item('item_dawnlight_pass') ? 'on' : '', 'Có giấy thông hành');
    pass.onclick = () => { pass.blur(); const on = !SaveManager.has_item('item_dawnlight_pass'); if (on) SaveManager.give_item('item_dawnlight_pass', true); else SaveManager.take_item('item_dawnlight_pass'); pass.classList.toggle('on', on); };
    towns.appendChild(pass);
    b.append(towns, h('div', 'note', 'Cả thành phố là một khối: ở tab Chọn, giữ chuột vào thành phố rồi kéo, hoặc bấm nút trên. Đường không tự nối, hãy tô bằng cọ đường ở tab Địa hình; cây, đất đã tô và đồ vật ở chỗ mới được dọn đi. Nút "Có giấy thông hành" chỉ để chơi thử: bật thì lính gác cho Kael vào trấn.'));
    b.appendChild(h('h4', '', 'Xoay vật sắp đặt'));
    this.angleBox(b);
    const v = h('div', 'row'), t = h('button', this.vary ? 'on' : '', 'Cây đá to nhỏ ngẫu nhiên');
    t.onclick = () => { this.vary = !this.vary; t.classList.toggle('on', this.vary); };
    v.appendChild(t); b.appendChild(v);
    this.gateBox(b, () => this.gate, (n) => { this.gate = n; });
    const jobs = [];
    for (const [group, list] of CATALOG) {
      b.appendChild(h('h4', '', group));
      const g = h('div', 'grid');
      for (const [name, id] of list) {
        const c = h('div', 'card'), im = h('img');
        im.alt = '';
        c.append(im, name);
        c.onclick = () => this.choose(id);
        this.cards.push([id, c]);
        g.appendChild(c);
        jobs.push(() => {
          const url = this.thumbUrl(id);
          if (url) im.src = url; else c.remove();
        });
      }
      b.appendChild(g);
    }
    const step = () => { for (let i = 0; i < 3 && jobs.length; i++) jobs.shift()(); if (jobs.length && this.tab === 'place' && this.on) setTimeout(step, 0); };
    step();
  }
  thumbUrl(id) {
    this.shots ??= new Map();
    if (!this.shots.has(id)) { const pre = this.map.prefabs.get(id); this.shots.set(id, pre && thumb(pre)); }
    return this.shots.get(id);
  }
  choose(id) {
    for (const [k, c] of this.cards) c.classList.toggle('on', k === id);
    this.spin = 0; this.scale = 1;
    this.setGhost(id);
    this.hint.textContent = HINT[isFall(id) ? 'fall' : this.ghost?.pre.drape ? 'slide' : 'place'];
    this.angleUi?.();
  }
  landTab(b) {
    const mk = (title, items, isOn, pick) => {
      b.appendChild(h('h4', '', title));
      const r = h('div', 'row'), all = [];
      for (const [id, name] of items) { const x = h('button', '', name); x.onclick = () => { pick(id); this.paintLand(); x.blur(); }; all.push([id, x]); r.appendChild(x); }
      b.appendChild(r);
      return () => all.forEach(([id, x]) => x.classList.toggle('on', isOn(id)));
    };
    const a = mk('Đồi và nước', BRUSHES, (i) => this.brush === i, (i) => { this.brush = i; if ((i === 'sea' || i === 'dry') && this.size < 8) { this.size = 8; this.sizeUi(); } });
    this.slider(b, 'Đồi cao', 1, MAX_TIERS, 1, () => this.tiers, (v) => { this.tiers = v; this.brush = 'mesa'; this.paintLand(); }, ' tầng');
    this.slider(b, 'Núi cao', 4, MAX_PEAK, 1, () => this.peak, (v) => { this.peak = v; this.brush = 'mount'; this.paintLand(); }, ' m');
    this.slider(b, 'Nước thấp hơn bờ', 0.1, 3.5, 0.1, () => this.water, (v) => { this.water = v; if (!['river', 'lake', 'tide'].includes(this.brush)) this.brush = 'tide'; this.paintLand(); }, ' m');
    const c = mk('Tô mặt đất', SOILS.map((n, i) => [i, n]), (i) => this.brush === 'paint' && this.soil === i, (i) => { this.brush = 'paint'; this.soil = i; });
    this.paintLand = () => { a(); c(); };
    this.paintLand();
    b.appendChild(h('h4', '', 'Cọ'));
    this.sizeUi = this.slider(b, 'Cỡ cọ', 0.5, 30, 0.5, () => this.size, (v) => { this.size = v; }, ' m');
    b.appendChild(h('div', 'note', 'Mỗi tầng đồi cao bằng một bậc thềm làng, vách đứng nên Kael không leo thẳng lên được: hãy đặt "Bậc thang gỗ" sát vách. Núi đá: chọn cỡ cọ to rồi kéo thành dãy, muốn núi thấp xuống thì chọn "Hạ thấp núi" rồi giữ chuột lên núi (giữ càng lâu càng thấp), hoặc kéo thanh "Núi cao" xuống rồi tô lên núi; "Trả đất cũ" để gọt bỏ hẳn. Đồi có sẵn cũng tô được: "Đắp mảng đồi" để đổi số tầng, "Bỏ một tầng" để hạ thấp hoặc san phẳng. Muốn qua suối thì đặt cầu. Thác nước nằm ở tab Đặt vật. Suối mới vẽ chạm suối có sẵn thì nước tự dốc dần cho liền nhau. Biển: chọn cỡ cọ to rồi kéo, bãi cát tự viền quanh bờ và sóng tự vỗ vào; phía tây bản đồ đã có biển sẵn. Muốn bỏ sông, biển: chọn "Xoá sông" rồi tô dọc theo sông. Muốn đổi mực nước chỗ đã có nước: chọn "Nâng hạ mực nước", chỉnh thanh "Nước thấp hơn bờ" rồi tô lên suối.'));
  }
  /** Thành phố dưới con trỏ; vật người chơi tự đặt trong đó thì vẫn chọn riêng được. */
  townAt() { const g = this.ground(this.mouse); return (g && this.map.towns.find((t) => !t.loose && within(t, g.x, g.z, 3.4))) ?? null; }
  /** Khung hộp ôm trọn cả thành phố. */
  townBox({ id }, box) { const { A, B, clear } = PLANS[id], { x, z } = this.ch.towns.get(id).group.position, m = clear > 9 ? clear - 2 : 2; box.min.set(x - A - m, 0, z - B - m); box.max.set(x + A + m, 16, z + B + m); this.hoverBox.visible = true; }
  /** Thôi dời: thị trấn về chỗ cũ. */
  dropTown() { const t = this.townMove; if (!t) return; this.townMove = null; if (t.hold && !t.moved) this.say(`Muốn sửa từng món trong ${NAMES[t.id]}: bấm nút tên thành phố ở mục "Phá nhóm thành phố"`); this.ch.towns.settle([t]); this.hint.textContent = HINT[this.tab]; }
  /** Đặt thị trấn xuống chỗ đang đứng. */
  putTown() {
    const { id } = this.townMove, { x, z } = this.ch.towns.get(id).group.position;
    this.townMove = null; this.hint.textContent = HINT[this.tab];
    // dọn đất chỗ mới mất vài giây: cho dòng báo kịp hiện ra trước
    this.say('Đang đặt ' + NAMES[id] + '…');
    setTimeout(() => { this.swap(moveTown(JSON.parse(JSON.stringify(this.map)), id, x, z)); this.say('Đã dời ' + NAMES[id] + '. Quay lại (Ctrl+Z) để trả về chỗ cũ'); }, 60);
  }
  mobTab(b) {
    b.appendChild(h('h4', '', 'Loại quái'));
    const r = h('div', 'grid'), all = [];
    for (const [id, k] of Object.entries(MOBS)) {
      const c = h('div', 'card' + (this.mob === id ? ' on' : '')), im = h('div');
      im.style.cssText = `width:74px;height:74px;margin:0 auto;image-rendering:pixelated;background:url(${BASE}anim8/${k.sheet}.png) 0 0 / ${74 * 12}px ${74 * (k.rows ?? 16)}px`;
      c.append(im, k.name);
      if (k.note) c.appendChild(h('div', 'note', k.note));
      c.onclick = () => { this.mob = id; all.forEach((x) => x.classList.toggle('on', x === c)); if (this.sel?.t === 'mob') this.editMob({ k: id }); };
      all.push(c); r.appendChild(c);
    }
    b.appendChild(r);
    b.appendChild(h('h4', '', 'Số lượng'));
    this.slider(b, 'Số con', 1, 8, 1, () => (this.sel?.t === 'mob' ? this.sel.s.n : this.count), (v) => { this.count = v; if (this.sel?.t === 'mob') this.editMob({ n: v }); });
    this.slider(b, 'Vùng đi lại', 1, 12, 0.5, () => (this.sel?.t === 'mob' ? this.sel.s.r : this.range), (v) => { this.range = v; if (this.sel?.t === 'mob') this.editMob({ r: v }); }, ' m');
    b.appendChild(h('div', 'note', 'Quái chết sẽ sống lại sau 90 giây, khi Kael đã đi xa. Quái chỉ xuất hiện khi chơi, không hiện trong lúc xây.'));
  }
  setTime(m) {
    this.clock = m;
    this.timeTxt.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60 | 0).padStart(2, '0')}`;
    const H = this.ch.host;
    H._apply_outdoor_light(m);
    H.light = { ...H._target_light.now };
    H._street_light();
  }

  // ------------------------------------------------------------ hình phụ trong cảnh
  buildGizmos() {
    const g = new THREE.Group();
    const line = (c) => new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false });
    this.hoverBox = new THREE.Box3Helper(new THREE.Box3(), 0xffffff); this.hoverBox.material = line(0xffffff); this.hoverBox.material.opacity = 0.5;
    this.selBox = new THREE.Box3Helper(new THREE.Box3(), 0xffc850); this.selBox.material = line(0xffc850);
    const ring = new THREE.BufferGeometry(); ring.setAttribute('position', new THREE.BufferAttribute(new Float32Array(65 * 3), 3));
    this.ring = new THREE.Line(ring, line(0xffe2a0)); this.ring.frustumCulled = false;
    this.marks = new THREE.Group();
    // mặt nước ngoài khung đất, để thấy vùng khơi mà đặt đảo; lúc lái tàu thì sea/water.js vẽ mặt nước thật
    const w = LAND.x0 + 2 - OUT.x0, water = new THREE.Mesh(new THREE.PlaneGeometry(w, OUT.z1 - OUT.z0).rotateX(-Math.PI / 2).translate(OUT.x0 + w / 2, -SEA - 0.03, (OUT.z0 + OUT.z1) / 2), new THREE.MeshLambertMaterial({ color: 0x1c5763 }));
    water.receiveShadow = true;
    g.add(this.hoverBox, this.selBox, this.ring, this.marks, this.zone.root, this.spots.root, water);
    for (const o of [this.hoverBox, this.selBox, this.ring]) { o.renderOrder = 999; o.visible = false; }
    return g;
  }
  drawRing(line, x, y, z, r) {
    const a = line.geometry.attributes.position;
    for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI * 2, X = x + Math.cos(t) * r, Z = z + Math.sin(t) * r; a.setXYZ(i, X, this.map.surface(X, Z, y) + 0.06, Z); }
    a.needsUpdate = true;
    line.visible = true;
  }
  /** area: đất chỉ đổi trong khung này, vòng nào ở đó thì vẽ lại cho ôm đất; không thì dựng lại hết. */
  syncMarks(area) {
    if (area) { for (const { children: [, ring], userData: { s } } of this.marks.children) if (area.distanceToPoint(new THREE.Vector2(s.x, s.z)) <= s.r) this.drawRing(ring, s.x, s.y, s.z, s.r); return; }
    for (const m of this.marks.children) { m.children.forEach((c) => { c.geometry?.dispose(); c.material.map?.dispose(); c.material.dispose(); }); }
    this.marks.clear();
    for (const s of this.map.spawns) {
      const g = new THREE.Group(), lab = label(`${MOBS[s.k].name} ×${s.n}`, this.sel?.s === s ? '#ffe28a' : '#ff9a86');
      lab.position.set(s.x, s.y + 1.6, s.z);
      const ring = new THREE.Line(this.ring.geometry.clone(), new THREE.LineBasicMaterial({ color: this.sel?.s === s ? 0xffe28a : 0xff5a45, depthTest: false, toneMapped: false }));
      ring.frustumCulled = false; ring.renderOrder = 998;
      this.drawRing(ring, s.x, s.y, s.z, s.r);
      g.add(lab, ring); g.userData.s = s;
      this.marks.add(g);
    }
  }

  // ------------------------------------------------------------ máy quay
  dolly(d) { const c = this.ch.camera; this.pos.addScaledVector(c.getWorldDirection(new THREE.Vector3()), d * Math.max(0.6, this.pos.y / 12)); }
  /** Điểm trên mặt đất ở giữa màn hình. */
  lookAt() { return this.ground(new THREE.Vector2(0.15 * mirror.k, 0)) ?? new THREE.Vector3(this.pos.x, 0, this.pos.z - 8); }
  fly(dt) {
    const k = this.keys, ax = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0);
    const arrows = !this.nudging, x = mirror.k * (ax('KeyD', 'KeyA') || (arrows && ax('ArrowRight', 'ArrowLeft'))), z = ax('KeyS', 'KeyW') || (arrows && ax('ArrowDown', 'ArrowUp')), y = ax('KeyQ', 'KeyE');
    const v = Math.max(6, this.pos.y * 1.1) * (k.has('ShiftLeft') || k.has('ShiftRight') ? 3 : 1) * dt, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    if (!k.has('ControlLeft') && !k.has('ControlRight')) { this.pos.x += (x * c + z * s) * v; this.pos.z += (z * c - x * s) * v; this.pos.y += y * v; }
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, OUT.x0, LAND.x1); this.pos.z = THREE.MathUtils.clamp(this.pos.z, LAND.z0, this.pos.x < LAND.x0 ? OUT.z1 : LAND.z1 + 20);
    const g = this.map.terrain.sample(this.pos.x, this.pos.z)?.y ?? 0;
    this.pos.y = THREE.MathUtils.clamp(this.pos.y, g + 0.8, TOP);
    const cam = this.ch.camera, near = Math.max(this.old.near, this.pos.y * 0.02), far = Math.max(this.old.far, this.pos.y * 3.5);
    // lên cao thì đẩy tầm nhìn ra xa, và đẩy mặt cắt gần theo để các lớp đất sát nhau không nhấp nháy
    if (Math.abs(cam.near / near - 1) > 0.05 || Math.abs(cam.far / far - 1) > 0.05) { cam.near = near; cam.far = far; cam.updateProjectionMatrix(); }
    cam.position.copy(this.pos);
    cam.rotation.set(-this.pitch, this.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
  }
  update(dt) {
    const { ch } = this, H = ch.host, w = ch.world;
    this.fly(dt);
    for (const z of H.OUTDOOR_ZONES) H._zone_roots[z].visible = true;
    for (const [z, grp] of Object.entries(w.zones)) grp.visible = z === '' || H.OUTDOOR_ZONES.includes(z);
    if (ch.zoo) ch.zoo.group.visible = false;
    H._player.visible = false;
    const lights = syncTree(H, ch.camera);
    H._player.visible = true;
    const mid = this.mid ??= new THREE.Vector3();
    const f = ch.camera.getWorldDirection(this.dir ??= new THREE.Vector3()), t = Math.min(28, f.y < -0.05 ? this.pos.y / -f.y : 28);
    mid.copy(this.pos).addScaledVector(f, t); mid.y = 0;
    ch.level(true, dt, mid, Math.max(260, this.pos.y * 2.2), this.pos.y < 160);
    this.map.stream((this.gaze ??= new THREE.Vector3()).copy(this.pos).addScaledVector(f, f.y < -0.05 ? Math.min(this.pos.y / -f.y, 90 + this.pos.y) : 90), 8, true);
    ch.weather.update(dt, mid, true, true);
    ch.towns.survey(mid, this.clock);
    ch.light(true, mid, lights);
    ch.ambience.update(dt, mid, true, true);
    ch.fog.density *= 0.35 * Math.min(1, 60 / this.pos.y) ** 1.5;
    const u = ch.g.post.uniforms;
    u.dof_strength.value = 0; u.vignette_strength.value = 0;
    shared.uPlayerScr.value.set(-1e5, -1e5); PEEP.uPeepAt.value[1] = 1e6;
    shared.uPlayerPos.value.set(0, 0, 1e5);
    this.spots.tick(this.gaze); if (this.zone.on) this.zone.tick();
    if (!this.drag) { this.map.raiseIsle(this.gaze); if (ch.harbour.key !== ch.harbour.sign()) ch.harbour.build(); }
    this.hover(dt);
  }

  // ------------------------------------------------------------ chuột
  aim(e) { this.mouse.set(((e.clientX / innerWidth) * 2 - 1) * mirror.k, 1 - (e.clientY / innerHeight) * 2); }
  /** Bắn tia nhìn qua m, quy về mặt đất phẳng của mã (engine/bend.js). */
  cast(m) { this.rc.setFromCamera(m, this.ch.camera); const T = this.map.terrain; flatten(this.rc.ray, (x, z) => Math.max(0, T.sample(x, z)?.y ?? 0)); return this.rc.ray; }
  /** Điểm chạm mặt đất của tia nhìn qua toạ độ màn hình m. */
  ground(m) {
    this.cast(m);
    const T = this.map.terrain, r = this.rc.ray, hit = T.bvh.raycastFirst(r, THREE.DoubleSide, 0, 4000);
    if (T.empty) return hit?.point ?? this.offing(r);
    const p = new THREE.Vector3(), end = (hit?.distance ?? 200) + 20;
    for (let t = Math.max(0, (r.origin.y - 45) / Math.max(1e-3, -r.direction.y)); t < end; t += 0.2) {      // cao hơn đỉnh núi thì chưa thể chạm gì
      const past = hit && t >= hit.distance;
      if (past) { const s = T.sample(hit.point.x, hit.point.z); if (!s || Math.abs(hit.point.y - s.b) > 0.6) return hit.point; }
      r.at(t, p);
      const s = T.sample(p.x, p.z);
      if (s && p.y <= s.y && p.y > s.y - 1.5) { p.y = s.y; return p; }
    }
    return hit?.point ?? this.offing(r);
  }
  /** Điểm trên mặt biển khơi, ngoài khung đất. */
  offing(r) { const p = r.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), SEA), new THREE.Vector3()); return p && p.x < LAND.x0 ? p : null; }
  /** Chỗ con trỏ chỉ vào khi đặt hay dời vật: mặt sàn (map/stilts.js) che mặt đất hoặc mặt nước phía sau nó. */
  spot(m, pre) {
    if (pre?.isle || pre?.sea) { return this.cast(m).intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), SEA), new THREE.Vector3()); }
    const g = this.ground(m);
    if (!pre || !this.map.stands(pre)) return g;
    const r = this.rc.ray, a = new THREE.Ray(), I = new THREE.Matrix4(), up = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p = new THREE.Vector3();
    let best = g, bd = g ? g.distanceTo(r.origin) : 300;
    for (const o of this.map.objects) for (const d of o.pre.decks ?? []) {
      I.multiplyMatrices(o.obj.matrixWorld, d.M);
      a.copy(r).applyMatrix4(I.clone().invert());
      if (a.direction.y >= 0 || !a.intersectPlane(up, p) || Math.abs(p.x) > d.w || Math.abs(p.z) > d.d) continue;
      p.applyMatrix4(I);
      const t = p.distanceTo(r.origin);
      if (t < bd) { bd = t; best = p.clone(); }
    }
    return best;
  }
  onPlane(y) {
    this.cast(this.mouse);
    const p = this.rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
    return p && p.distanceTo(this.rc.ray.origin) < 200 ? p : null;
  }
  /** Vật dưới con trỏ: vật đặt thêm hoặc vật có sẵn. */
  under() {
    this.cast(this.mouse);
    const r = this.rc.ray, v = new THREE.Vector3(), g = this.ground(this.mouse), max = g ? g.distanceTo(r.origin) + 1.5 : Math.max(300, this.pos.y * 3);
    let best = null, bd = max;
    const test = (box, res) => {
      if (!r.intersectBox(box, v)) return;
      const d = v.distanceTo(r.origin);
      if (d < bd) { bd = d; best = res(); }
    };
    const box = new THREE.Box3();
    for (const o of this.map.objects) if (!o.obj.visible) continue; else if (o.pre.hill) { const q = this.rc.intersectObjects(o.obj.children, true)[0]; if (q && q.distance < bd + 1.5) { bd = q.distance; best = { t: 'obj', o }; } } else if (o.pre.decks || o.pre.isle) {
      // sàn rộng: chỉ tính khi chạm đúng ván, nhà, để bấm được đồ đặt trên sàn
      if (!r.intersectBox(box.copy(o.pre.box).applyMatrix4(o.obj.matrixWorld), v)) continue;
      const q = this.rc.intersectObjects(o.obj.children, true)[0];
      if (q && q.distance < bd) { bd = q.distance; best = { t: 'obj', o }; }
    } else { box.copy(o.pre.box).applyMatrix4(o.obj.matrixWorld); test(box, () => ({ t: 'obj', o })); }
    // đồi: khung hộp trùm cả cây cỏ đứng trước nó, nên chỉ tính khi tia nhìn chạm đúng vách hoặc mặt đồi
    const slope = (b) => { if (g && g.y > b.min.y + 0.3 && box.copy(b).expandByScalar(0.15).containsPoint(g)) { const d = g.distanceTo(r.origin); if (d < bd) { bd = d; return true; } } return false; };
    for (const e of this.map.prefabs.ents.values()) if (!this.map.prefabs.gone(e)) { if (e.hill && e.colIx.length) { if (slope(e.box)) best = { t: 'ent', e }; } else {
      // ảnh cây cỏ có nhiều khoảng trống quanh thân: chỉ tính phần giữa, để bấm được vật phía sau
      box.copy(e.box);
      if (e.sprite) { const w = (box.max.x - box.min.x) * 0.2; box.min.x += w; box.max.x -= w; box.max.y -= (box.max.y - box.min.y) * 0.2; }
      test(box, () => ({ t: 'ent', e }));
    } }
    for (const t of this.map.towns) if (t.loose) { const q = this.ch.towns.get(t.id).loose.pick(r, bd); if (q) { bd = q.distance; best = { t: 'obj', o: q.o }; } }
    const who = this.spots.under(r, bd, v); if (who) { bd = who.d; best = { t: 'obj', o: who.o }; }
    // khu có rào (nghĩa trang): khung trùm cả khoảng trống bên trong, nên đồ đứng trong đó được chọn trước
    if (best && !best.o?.town && !best.o?.pre?.isle && !best.o?.pre?.hill && !best.e?.hill) {
      const yard = this.boxOf(best), s = yard.getSize(new THREE.Vector3());
      if (Math.min(s.x, s.z) > 9 && s.y < 5) {
        bd = max;
        for (const o of this.map.objects) if (o !== best.o && !o.pre.hill && o.x > yard.min.x && o.x < yard.max.x && o.z > yard.min.z && o.z < yard.max.z) { box.copy(o.pre.box).applyMatrix4(o.obj.matrixWorld); test(box, () => ({ t: 'obj', o })); }
      }
    }
    return best;
  }
  boxOf(s) { return s.t === 'obj' ? (s.o.box ?? s.o.pre.box).clone().applyMatrix4(s.o.obj.matrixWorld) : s.e.box; }
  same(a, b) { return a && b && a.o === b.o && a.e === b.e && a.s === b.s; }

  hover(dt) {
    this.hoverBox.visible = this.ring.visible = false;
    if (!this.over && !this.drag) { if (this.ghost) this.ghost.obj.visible = false; return; }
    if (this.look) return;
    if (this.townMove) { const g = this.ground(this.mouse), t = this.townMove; if (g) { const x = Math.round(g.x + (t.dx ?? 0)), z = Math.round(g.z + (t.dz ?? 0)); if (Math.hypot(x - t.x, z - t.z) > 2) t.moved = true; if (t.moved || !t.hold) this.ch.towns.settle([{ id: t.id, x, z }]); } this.townBox(t, this.hoverBox.box); return; }
    if (this.tab === 'pick' && !this.drag) {
      if ((this.tick = (this.tick || 0) + 1) % 2 === 0) { this.hot = this.under(); this.hotTown = this.hot?.t === 'obj' ? null : this.townAt(); }
      if (this.hotTown) { this.townBox(this.hotTown, this.hoverBox.box); return; }
      if (this.hot && !this.same(this.hot, this.sel)) { this.hoverBox.box.copy(this.boxOf(this.hot)); this.hoverBox.visible = true; }
      return;
    }
    if (this.tab === 'zones') { this.zone.hover(); return; }
    // đang tô thì giữ nguyên độ cao lúc bắt đầu, để cọ không nhảy khi mảng đồi nhô lên dưới con trỏ
    const g = this.drag?.k === 'land' || this.drag?.k === 'trees' || this.drag?.k === 'height' ? this.onPlane(this.drag.h) : this.spot(this.mouse, this.tab === 'place' ? this.ghost?.pre : this.drag ? this.sel?.o?.pre : null);
    if (!g) { if (this.ghost) this.ghost.obj.visible = false; return; }
    if (this.tab === 'place' && this.ghost) {
      this.ghost.obj.visible = true;
      if (this.ghost.pre.fall) {
        const f = this.map.fall(g.x, g.z, FALL_W * this.scale);
        if (f) { Object.assign(this.ghost, f, { aim: g }); this.map.place(this.ghost); }
        this.ghost.fits = this.ghost.obj.visible = !!f;
        return;
      }
      if (this.ghost.pre.drape) {
        const q = this.lean(g), o = this.ghost;
        if (o.x !== q.x || o.z !== q.z || o.r !== q.r || o.s !== this.scale) { Object.assign(o, q, { s: this.scale }); this.map.place(o); }
        return;
      }
      Object.assign(this.ghost, this.snap(g), { g: this.level(g), r: this.spin, s: this.scale });
      this.map.place(this.ghost);
    } else if (this.tab === 'land') {
      if (this.drag?.k === 'land') this.stroke(g, dt);
      this.drawRing(this.ring, g.x, this.level(g), g.z, this.size);
    } else if (this.tab === 'trees') {
      if (this.drag?.k === 'trees') this.trees.stroke(g);
      this.drawRing(this.ring, g.x, this.level(g), g.z, this.trees.size);
    } else if (this.tab === 'height') {
      if (this.drag?.k === 'height') this.height.stroke(g);
      this.height.tell(g); this.drawRing(this.ring, g.x, this.level(g), g.z, this.height.size);
    } else if (this.tab === 'mobs') this.drawRing(this.ring, g.x, this.level(g), g.z, this.range);
    if (this.drag?.k === 'move') this.dragTo(g);
  }
  cornerKey(x, z) { return key(Math.round(x / CELL), Math.round(z / CELL)); }
  /** Độ cao đất gốc tại điểm trên mặt đất đã sửa. */
  level(p) {
    const T = this.map.terrain;
    return T.sample(p.x, p.z)?.b ?? T.land(p.x, p.z, p.y + 0.6) ?? p.y;
  }

  down(e) {
    this.aim(e); this.over = true;
    document.activeElement?.blur?.();
    if (e.button === 2) { this.look = true; return; }
    if (e.button !== 0) return;
    if (this.drag?.carry) { this.endDrag(); return; }
    if (this.townMove) { this.putTown(); return; }
    if (this.tab === 'zones') { this.zone.down(); return; }
    const g = this.spot(this.mouse, this.tab === 'place' ? this.ghost?.pre : null);
    if (this.tab === 'pick') {
      const u = this.under(), t = u?.t === 'obj' ? null : this.townAt(), at = t && this.ground(this.mouse);
      if (t) { this.select(null); this.townMove = { ...t, hold: true, dx: t.x - at.x, dz: t.z - at.z }; this.say(NAMES[t.id] + ': giữ chuột và kéo để dời cả thành phố, thả ra để đặt'); return; }
      this.select(u);
      const from = u && this.spot(this.mouse, u.o?.pre);
      if (from) this.drag = { k: 'move', from: from.clone(), moved: false };
    } else if (this.tab === 'place') { if (this.ghost && g) this.put(g); } else if (this.tab === 'land') {
      if (g) {
        this.landDrag(g);
      }
    } else if (this.tab === 'trees') { if (g) this.trees.start(g); } else if (this.tab === 'height') { if (g) this.height.start(g); } else if (g) {
      const near = this.map.spawns.find((s) => Math.hypot(s.x - g.x, s.z - g.z) < 1.3);
      if (near) { this.select({ t: 'mob', s: near }); this.setTab('mobs'); } else {
        const s = { k: this.mob, x: g.x, y: g.y, z: g.z, n: this.count, r: this.range };
        this.run({ do: () => { this.map.spawns.push(s); this.syncMarks(); }, undo: () => { this.map.spawns.splice(this.map.spawns.indexOf(s), 1); if (this.sel?.s === s) this.select(null); this.syncMarks(); } });
      }
    }
  }
  move(e) {
    this.aim(e);
    this.over = e.target === this.ch.g.renderer.domElement;
    if (this.look) { this.yaw -= e.movementX * mirror.k * 0.0035; this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0035, -0.5, 1.55); }
  }
  up(e) { if (e.button === 2) this.look = false; if (e.button === 0 && this.zone.drag) { this.zone.up(); return; } if (e.button === 0 && this.townMove?.hold) { if (this.townMove.moved) this.putTown(); else this.dropTown(); return; } if (e.button === 0 && !this.drag?.carry) this.endDrag(); }
  /** Nhấc vật đang chọn theo con trỏ, bấm lần nữa để thả. */
  carry() {
    const s = this.sel;
    if (!s || s.t === 'mob' || this.drag) return;
    const o = s.o ?? s.e.at;
    this.drag = { k: 'move', carry: true, from: new THREE.Vector3(o.x, 1e3, o.z), moved: false };
    this.hint.textContent = HINT.carry;
  }
  dropCarry() { const d = this.drag; this.endDrag(); if (d.moved) { this.undo(); this.redoList.pop(); this.buttons(); } }
  endDrag() {
    const d = this.drag;
    this.drag = null;
    if (d?.carry) this.hint.textContent = HINT[this.tab];
    if (!d) return;
    if (d.k === 'trees') this.trees.end(d);
    if (d.k === 'height') this.height.end(d);
    if (d.k === 'land' && this.brush === 'dry' && (d.rim ? !d.salt : !d.before.size)) this.say(d.rim ? 'Biển ngoài mép tây bản đồ là biển cố định, không xoá được' : 'Chỗ này không có biển. Sông suối thì dùng "Xoá sông"');
    if (d.k === 'land' && (this.brush === 'river' || this.brush === 'sea') && d.before.size) {
      joinSea(this.map.terrain, CELL, EDGE, (ix, iz, e) => { const k = key(ix, iz); if (!d.before.has(k)) d.before.set(k, e); d.box.expandByPoint(new THREE.Vector2(ix * CELL, iz * CELL)); });
    }
    if (d.k === 'land' && this.brush === 'fill' && d.before.size) {
      this.map.terrain.tidyBanks([...d.before.keys()].map(unkey), (ix, iz, e) => { const k = key(ix, iz); if (!d.before.has(k)) d.before.set(k, e); d.box.expandByPoint(new THREE.Vector2(ix * CELL, iz * CELL)); });
    }
    if (d.k === 'land' && (d.before.size || d.hills.size || d.peaks.length !== this.map.terrain.peaks.list.length)) {
      const T = this.map.terrain, after = new Map([...d.before.keys()].map((k) => [k, T.v.get(k) ?? null])), before = d.before, box = d.box.expandByScalar(1);
      const hillsBefore = d.hills, hillsAfter = new Map([...d.hills.keys()].map((k) => [k, T.mesa.get(...unkey(k)) ?? null]));
      const fit = (moved) => { if (this.map.settle(box) || moved || d.thaw.length) this.map.rebuild(); this.syncMarks(box); };      // không vật nào nhúc nhích thì khỏi dựng lại va chạm
      const rockBefore = d.peaks, rockAfter = T.peaks.list.slice();
      const put = (m, hills, rock) => { T.peaks.replace(rock); for (const [k, v] of m) T.set(...unkey(k), v); for (const [k, v] of hills) T.mesa.set(...unkey(k), v); T.flush(); fit(); this.selBoxSync(); };
      this.run({ do: () => { for (const o of d.thaw) o.do(); put(after, hillsAfter, rockAfter); }, undo: () => { for (const o of d.thaw) o.undo(); put(before, hillsBefore, rockBefore); } }, true);
      T.flush(); fit(d.moved);
    } else if (d.k === 'move' && d.moved) {
      const o = this.sel.o, a = d.start, b = { p: o.p, x: o.x, z: o.z, g: o.g, r: o.r }, put = (v) => { Object.assign(o, v); this.map.place(o); this.ride(d.riders, v); this.map.rebuild(); this.selBoxSync(); };
      if (d.op) { const op = d.op; this.run({ do: () => { op.do(); put(b); }, undo: () => { this.ride(d.riders, a); op.undo(); } }, true); } else this.run({ do: () => put(b), undo: () => put(a) }, true);
      this.map.rebuild();
    }
  }

  // ------------------------------------------------------------ vật thể
  setGhost(id) {
    if (this.ghost) { this.map.group.remove(this.ghost.obj); this.ghost = null; }
    if (!id) return;
    const pre = this.map.prefabs.get(id);
    if (!pre) return;
    this.ghost = { p: id, pre, obj: pre.make(), dy: SINK[id] ?? 0, x: 0, z: 0, g: 0, r: 0, s: 1 };
    this.ghost.obj.visible = false;
    this.map.group.add(this.ghost.obj);
  }
  /** Chỗ đặt dòng đất đá lở: chân sườn núi gần con trỏ, quay theo hướng dốc cộng góc đang xoay. */
  lean(g) {
    const f = this.map.slope(g.x, g.z) ?? { x: g.x, z: g.z, r: 0 };
    return { ...f, r: (Math.round(f.r + this.spin) + 360) % 360, g: this.level({ x: f.x, y: g.y, z: f.z }) };
  }
  put(g) {
    if (this.ghost.pre.fall) return void this.putFall();
    const q = this.ghost, o = { p: q.p, ...this.snap(g), g: this.level(g), dy: q.dy, r: this.spin, s: this.scale, ...(this.gate && !q.pre.isle && !q.pre.inst ? { n: this.gate } : {}) };
    if (q.pre.drape) Object.assign(o, this.lean(g));
    if (q.pre.isle) Object.assign(o, { p: growIsle(o.p, o.s), s: 1 });
    this.addOp(o);
    if (this.vary && q.pre.sprite) { this.scale = Math.round((0.8 + Math.random() * 0.45) * 100) / 100; this.spin = Math.random() < 0.5 ? 0 : 15; }
  }
  /** Đặt thác; chân thác đang là đất bằng thì khơi luôn một vũng nước để nối sông vào. Cả hai là một bước hoàn tác. */
  putFall() {
    const q = this.ghost, T = this.map.terrain, w = FALL_W * this.scale;
    if (!q.fits) { this.say('Thác cần một vách đồi, vách núi hoặc bờ sông cao. Hãy trỏ vào sát vách'); return; }
    let f = { p: q.p, x: q.x, z: q.z, g: q.g, r: q.r };
    const a = THREE.MathUtils.degToRad(q.r), d = fallReach(q.p) + w * 0.4, at = new THREE.Vector3(q.x + Math.sin(a) * d, q.g, q.z + Math.cos(a) * d), s = T.sample(at.x, at.z), old = T.raw(at.x, at.z, 60), n = this.undoList.length;
    if (!s?.wet && !s?.hill && old.w === null && Math.abs((old.y ?? 0) - q.g) < 0.5) {
      const keep = [this.brush, this.size, this.water];
      [this.brush, this.size, this.water] = ['lake', w * 0.8, WATER];
      this.landDrag(at); this.stroke(at, 0); this.endDrag();
      [this.brush, this.size, this.water] = keep;
      f = this.map.fall(q.aim.x, q.aim.z, w) ?? f;
    }
    this.addOp({ ...f, dy: 0, s: 1 });
    const ops = this.undoList.splice(n);
    if (ops.length) { this.undoList.push({ do: () => ops.forEach((o) => o.do()), undo: () => [...ops].reverse().forEach((o) => o.undo()) }); this.buttons(); }
  }
  /** Hai đầu của một nhịp rào. */
  ends(o) { const a = THREE.MathUtils.degToRad(o.r), l = (o.pre.span * o.s) / 2, x = Math.cos(a) * l, z = -Math.sin(a) * l; return [[o.x - x, o.z - z], [o.x + x, o.z + z]]; }
  /** Chỗ đặt của vật sắp đặt; đầu rào gần đầu rào khác thì hít vào cho liền cọc. */
  snap(g) {
    const q = this.ghost, at = { x: g.x, z: g.z };
    if (!q.pre.span) return at;
    let bd = 0.8, best = at;
    const mine = this.ends({ pre: q.pre, ...at, r: this.spin, s: this.scale });
    for (const o of this.map.objects) if (o.pre.span) for (const [x, z] of this.ends(o)) for (const [u, w] of mine) { const d = Math.hypot(x - u, z - w); if (d < bd) { bd = d; best = { x: at.x + x - u, z: at.z + z - w }; } }
    return best;
  }
  addOp(o) {
    let live = null;
    this.run({ do: () => { if (live) { this.map.objects.push(live); this.map.group.add(live.obj); this.map.place(live); } else live = this.map.add({ ...o }); this.map.rebuild(); }, undo: () => { if (this.sel?.o === live) this.select(null); this.map.remove(live); this.map.rebuild(); } });
    return live;
  }
  select(s) {
    this.sel = s;
    this.selBoxSync();
    this.showSel();
    if (this.marks) this.syncMarks();
  }
  selBoxSync() {
    if (!this.selBox) return;
    const s = this.sel;
    this.selBox.visible = !!s && s.t !== 'mob';
    if (this.selBox.visible) this.selBox.box.copy(this.boxOf(s));
  }
  /** Vật có sẵn: xoá bản gốc rồi đặt bản sao cùng chỗ để dời, xoay được. Trả về thao tác để hoàn tác. */
  detach(e) {
    const g = this.map.terrain.sample(e.at.x, e.at.z)?.b ?? this.map.terrain.land(e.at.x, e.at.z, e.at.y + 0.6) ?? e.at.y;
    const o = { p: this.map.prefabs.idOf(e), x: e.at.x, z: e.at.z, g, dy: e.at.y - g, r: 0, s: e.wild ?? 1 };
    let live = null;
    const op = {
      do: () => { this.map.erase(e.ref); if (live) { this.map.objects.push(live); this.map.group.add(live.obj); } else live = this.map.add(o); this.map.rebuild(); this.select({ t: 'obj', o: live }); },
      undo: () => { this.map.remove(live); this.map.restore(e.ref); this.map.settle(); this.map.rebuild(); this.select(null); },
    };
    op.do();
    return op;
  }
  dragTo(g) {
    const d = this.drag;
    if (!d.moved) {
      if (g.distanceTo(d.from) < 0.25) return;
      if (this.sel.t === 'ent') d.op = this.detach(this.sel.e);
      const o = this.sel.o;
      d.moved = true; d.start = { p: o.p, x: o.x, z: o.z, g: o.g, r: o.r };
      if (o.p === YARD) { const b = this.boxOf(this.sel); d.riders = this.map.objects.filter((q) => /mộ/.test(q.p) && q.x > b.min.x && q.x < b.max.x && q.z > b.min.z && q.z < b.max.z).map((q) => ({ q, x: q.x - o.x, z: q.z - o.z })); }
    }
    const o = this.sel.o;
    if (o.pre.fall) {      // thác bám sang vách mới; chỗ không có vách thì đứng yên
      const f = this.map.fall(g.x, g.z, fallWidth(o.p));
      if (f) { Object.assign(o, f); this.map.place(o); this.selBoxSync(); }
      return;
    }
    if (o.pre.drape) { const f = this.map.slope(g.x, g.z); if (f) { Object.assign(o, f, { r: (Math.round(f.r) + 360) % 360, g: this.level({ x: f.x, y: g.y, z: f.z }) }); this.map.place(o); this.selBoxSync(); return; } }
    o.x = d.start.x + g.x - d.from.x; o.z = d.start.z + g.z - d.from.z; o.g = this.level(g);
    this.map.place(o); this.ride(d.riders, o);
    this.selBoxSync();
  }
  /** Kéo nghĩa trang thì các ngôi mộ trong rào đi cùng. */
  ride(riders, at) { for (const { q, x, z } of riders ?? []) { q.x = at.x + x; q.z = at.z + z; q.g = at.g; this.map.place(q); } }
  /** Đổi thuộc tính của vật đang chọn (hoặc của vật sắp đặt). */
  tweak(f) {
    if (!this.sel || this.sel.t === 'mob') return;
    const op = this.sel.t === 'ent' ? this.detach(this.sel.e) : null, o = this.sel.o, a = { p: o.p, x: o.x, z: o.z, g: o.g, r: o.r, s: o.s, dy: o.dy, n: o.n }, b = { ...a, ...f(o) };
    const put = (v) => { Object.assign(o, v); this.map.place(o); this.map.rebuild(); this.selBoxSync(); };
    put(b);
    this.run(op ? { do: () => { op.do(); put(b); }, undo: () => { op.undo(); Object.assign(o, a); } } : { do: () => put(b), undo: () => put(a) }, true);
  }
  turn(k) { this.face((r) => r + k * 15); }
  /** Xoay vật đang chọn hoặc sắp đặt tới góc f(góc hiện tại), tính bằng độ. */
  face(f) {
    const w = (r) => ((Math.round(f(r)) % 360) + 360) % 360;
    if (this.ghost) this.spin = w(this.spin); else this.tweak((o) => ({ r: w(o.r) }));
    this.angleUi?.();
  }
  /** Khung xoay: thanh góc và các nút, dùng chung cho tab Chọn và tab Đặt vật. */
  angleBox(host) {
    const now = () => (this.ghost ? this.spin : this.sel?.o?.r ?? 0), row = h('div', 'row');
    const l = h('label', 'sl', 'Góc xoay'), i = h('input'), v = h('span');
    Object.assign(i, { type: 'range', min: 0, max: 355, step: 5 });
    const show = () => { i.value = now(); v.textContent = `${Math.round(now())}°`; };
    // kéo thanh thì xem trước ngay, thả ra mới ghi thành một bước để quay lại được
    let from = null;
    i.oninput = () => {
      if (this.ghost) this.spin = +i.value;
      else if (this.sel?.t === 'obj') { from ??= this.sel.o.r; this.sel.o.r = +i.value; this.map.place(this.sel.o); this.selBoxSync(); }
      v.textContent = `${i.value}°`;
    };
    i.onchange = () => { const r = +i.value; if (from !== null) { this.sel.o.r = from; from = null; } this.face(() => r); };
    l.append(i, v); host.append(l, row);
    for (const [t, d] of [['Xoay trái 15°', 15], ['Xoay phải 15°', -15], ['Xoay 90°', 90], ['Về 0°', null]]) { const x = h('button', '', t); x.onclick = () => { this.face((r) => (d === null ? 0 : r + d)); x.blur(); }; row.appendChild(x); }
    this.angleUi = show;
    show();
  }
  grow(k) { const f = (v) => THREE.MathUtils.clamp(Math.round(v * (k > 0 ? 1.1 : 1 / 1.1) * 1000) / 1000, 0.2, 5); if (this.ghost) this.scale = f(this.scale); else this.tweak((o) => (o.pre.fall ? { p: widenFall(o.p, THREE.MathUtils.clamp(fallWidth(o.p) * (k > 0 ? 1.1 : 1 / 1.1), 0.8, 12)) } : o.pre.isle ? { p: growIsle(o.p, k > 0 ? 1.1 : 1 / 1.1) } : { s: f(o.s) })); }
  /** Đang chọn vật thì phím mũi tên nhích vật chứ không bay máy quay. */
  get nudging() { return this.tab === 'pick' && !!this.sel && this.sel.t !== 'mob' && !this.drag; }
  nudge(i, j, d) {
    const q = Math.round(this.yaw / (Math.PI / 2)) * (Math.PI / 2), c = Math.round(Math.cos(q)), s = Math.round(Math.sin(q)), dx = (i * c + j * s) * d, dz = (j * c - i * s) * d;
    this.tweak((o) => { const x = o.x + dx, z = o.z + dz; return { x, z, g: o.pre.fall ? o.g : this.level({ x, z, y: o.g }) }; });
  }
  lift(k) { this.tweak((o) => ({ dy: Math.round((o.dy + k * 0.1) * 100) / 100 })); }
  duplicate() {
    const s = this.sel;
    if (!s || s.t === 'mob') return;
    if (s.o?.spot) { this.say('Mỗi người, mỗi chỗ nhiệm vụ chỉ có một, không nhân đôi được'); return; }
    const src = s.t === 'obj' ? s.o : { p: this.map.prefabs.idOf(s.e), x: s.e.at.x, z: s.e.at.z, g: this.map.terrain.land(s.e.at.x, s.e.at.z, s.e.at.y + 0.6) ?? s.e.at.y, r: 0, s: s.e.wild ?? 1, dy: 0 };
    if (src.town) {
      const w = this.boxOf(s).getSize(new THREE.Vector3()).x; let o = null;
      this.run({ do: () => { if (o) { o.off = false; this.map.place(o); } else o = src.town.copy(src, { x: src.x + w + 0.3 }); }, undo: () => { if (this.sel?.o === o) this.select(null); o.off = true; this.map.place(o); } });
      this.select({ t: 'obj', o });
      return;
    }
    // nhịp rào thì nối tiếp theo hướng đang xoay, vật khác thì đặt sang bên cạnh
    const w = this.boxOf(s).getSize(new THREE.Vector3()).x, span = (src.pre?.span ?? 0) * src.s, a = THREE.MathUtils.degToRad(src.r);
    const o = this.addOp({ p: src.p, x: src.x + (span ? Math.cos(a) * span : w + 0.3), z: src.z - (span ? Math.sin(a) * span : 0), g: src.g, dy: src.dy, r: src.r, s: src.s, ...(src.n ? { n: src.n } : {}), ...(src.pre?.person && src.w ? { w: src.w } : {}) });
    if (o) this.select({ t: 'obj', o });
  }
  del() {
    if (this.tab === 'zones') { this.zone.del(); return; }
    const s = this.sel;
    if (!s) return;
    if (s.o?.spot) { this.say('Người và chỗ nhiệm vụ chỉ dời được, không xoá được, để nhiệm vụ không bị kẹt'); return; }
    this.select(null);
    const m = this.map;
    if (s.t === 'mob') this.run({ do: () => { m.spawns.splice(m.spawns.indexOf(s.s), 1); this.syncMarks(); }, undo: () => { m.spawns.push(s.s); this.syncMarks(); } });
    else if (s.o?.town) { const put = (off) => { s.o.off = off; m.place(s.o); }; this.run({ do: () => put(true), undo: () => put(false) }); }
    else if (s.t === 'ent') this.run({ do: () => m.erase(s.e.ref), undo: () => { m.restore(s.e.ref); m.settle(); } });
    else this.run({ do: () => { m.remove(s.o); m.rebuild(); }, undo: () => { m.objects.push(s.o); m.group.add(s.o.obj); m.rebuild(); } });
  }
  editMob(v) {
    const s = this.sel.s, a = { ...s }, put = (x) => { Object.assign(s, x); this.syncMarks(); };
    this.run({ do: () => put(v), undo: () => put(a) });
  }

  // ------------------------------------------------------------ địa hình
  /** Bắt đầu một nét địa hình tại g. */
  landDrag(g) {
    const thaw = this.brush === 'cut' && this.map.terrain.peaks.at(g.x, g.z) ? [] : this.melt(g.x, g.z, 0.3);
    if (thaw.length) g = new THREE.Vector3(g.x, this.map.surface(g.x, g.z, thaw[0].b), g.z);
    const M = this.map.terrain.mesa, level = this.level(g), n = M.at(g.x, g.z)?.n ?? 0;
    this.drag = { k: 'land', thaw: [], before: new Map(), hills: new Map(), ...this.lowering(g), level: M.near(g.x, g.z, this.size + 1, level), h: g.y, n, wet: this.wetSpots(), peaks: this.map.terrain.peaks.list.slice(), last: g.clone(), box: new THREE.Box2() };
    this.pour(thaw);
  }
  /** Nét này có phải để hạ núi: cọ "Hạ thấp núi", "Bỏ một tầng" bấm vào núi, hoặc "Núi đá" bấm vào chỗ núi đang cao hơn mức đã chọn (hạ về đúng mức đó). */
  lowering(g) {
    const P = this.map.terrain.peaks, b = this.brush;
    if (b === 'sink') { if (!P.near(g.x, g.z, this.size)) this.say('Chỗ này không có núi đá. Đồi cỏ thì dùng "Bỏ một tầng"'); return { sink: 0 }; }
    if (b === 'cut' && P.at(g.x, g.z)) return { sink: 0 };
    return b === 'mount' && P.height(g.x, g.z) > this.peak + 0.5 ? { sink: this.peak } : {};
  }
  /** Hạ núi quanh (x, z). to = 0: giữ chuột càng lâu núi càng thấp; to > 0: hạ ngay về độ cao đó. */
  lower(x, z, to, dt) {
    const P = this.map.terrain.peaks, d = this.drag, r = Math.max(2, this.size), old = d.rock && Math.hypot(d.rock.x - x, d.rock.z - z) < r * 0.25;
    const s = old ? d.rock : { x, z, r, h: 0, b: 0 };
    d.ebb = (d.ebb ?? 0.8) + dt * 7;
    const n = Math.floor((to ? P.height(s.x, s.z) - to : d.ebb) * 10) / 10;
    if (n < 0.1 || !P.near(s.x, s.z, r)) return;
    d.ebb -= n;
    d.rock = P.sink(s, n);
  }
  /** Đồi có sẵn chạm vào cọ đồi: gỡ khối cũ, trả về hình của nó để dựng lại thành mảng đồi sửa được. */
  melt(x, z, r) {
    if (this.brush !== 'mesa' && this.brush !== 'cut') return [];
    const m = this.map, out = [], hit = (b) => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r;
    // cả một nét chỉ lọc đồi có sẵn một lần; gỡ xong quả nào thì lọc lại
    const d = this.drag?.k === 'land' ? this.drag : {}, all = d.pool ??= { ents: [...m.prefabs.ents.values()].filter((e) => e.hill), objs: m.objects.filter((o) => o.pre.hill) };
    const list = all.ents.filter((e) => !m.prefabs.gone(e) && hit(e.box)).map((e) => ({ e })).concat(all.objs.filter((o) => hit(this.boxOf({ t: 'obj', o }))).map((o) => ({ o })));
    for (const s of list) {
      const h = m.hillGrid(s);
      if (!h.cells.some((c) => Math.hypot(c.ix * CELL - x, c.iz * CELL - z) <= r + CELL)) continue;
      let trees = null;
      h.op = {
        do: () => {
          if (s.e) m.erase(s.e.ref); else m.remove(s.o);
          if (trees) for (const o of trees) { m.objects.push(o); m.group.add(o.obj); } else trees = h.trees.map((t) => m.add(t)).filter(Boolean);
        },
        undo: () => { for (const o of trees) m.remove(o); if (s.e) m.restore(s.e.ref); else { m.objects.push(s.o); m.group.add(s.o.obj); } },
      };
      h.op.do();
      d.pool = null;
      out.push(h);
    }
    return out;
  }
  pour(list) {
    const d = this.drag, M = this.map.terrain.mesa;
    for (const { b, cells, box, op } of list) {
      for (const { ix, iz, n } of cells) {
        const k = key(ix, iz), e = M.get(ix, iz);
        if (e && e.n >= n) continue;
        if (!d.hills.has(k)) d.hills.set(k, e ?? null);
        M.set(ix, iz, { n, b });
      }
      d.box.expandByPoint(new THREE.Vector2(box.min.x, box.min.z)); d.box.expandByPoint(new THREE.Vector2(box.max.x, box.max.z));
      d.thaw.push(op);
      d.n = M.at(d.last.x, d.last.z)?.n ?? d.n;
    }
  }
  stroke(g, dt) {
    const T = this.map.terrain, d = this.drag, R = this.size, b = this.brush, near = [];
    d.box.expandByPoint(new THREE.Vector2(g.x - R, g.z - R)); d.box.expandByPoint(new THREE.Vector2(g.x + R, g.z + R));
    // kéo nhanh: rải thêm nét giữa hai khung hình để suối, đường không bị đứt
    const from = d.last ?? g, n = Math.min(24, Math.ceil(from.distanceTo(g) / Math.max(0.4, R * 0.4))) || 1;
    d.last = g.clone();
    for (let q = 1; q <= n; q++) {
      const X = from.x + ((g.x - from.x) * q) / n, Z = from.z + ((g.z - from.z) * q) / n;
      if (d.sink !== undefined) { this.lower(X, Z, d.sink, dt / n); continue; }
      near.length = 0;
      this.pour(this.melt(X, Z, R));
      const soft = b === 'paint' || b === 'reset' || b === 'river' || b === 'lake';
      for (const v of T.around(X, Z, b === 'fill' || b === 'dry' ? R + 2.5 : b === 'sea' ? R + BEACH + 2.2 : soft ? R + REACH : R, d.level)) near.push(v);
      if (b === 'mesa') T.mesa.paint(near, d.level, { to: this.tiers, r: R }, d.hills);
      else if (b === 'cut') T.mesa.paint(near, d.level, { down: Math.max(0, d.n - 1) }, d.hills);
      else if (b === 'reset') T.mesa.paint(near.filter((v) => v.d <= R), d.level, { down: 0 }, d.hills);
      if (b === 'mount' || b === 'reset') this.mount(X, Z, b === 'mount' ? this.peak : 0);
      if (b === 'mesa' || b === 'cut' || b === 'mount') continue;
      const salt = near.some((v) => v.e?.q !== undefined);
      if (salt && b === 'river') this.shore(d, X, Z, R);
      if (b === 'sea') { this.surf(near, d, X, Z); continue; }
      if (b === 'dry') { this.dry(near, d, X, Z); continue; }
      const pools = b === 'river' || b === 'lake' ? d.wet.filter(([x, z, y]) => Math.abs(d.level - this.water - y) > 0.03 && Math.hypot(x - X, z - Z) < R + 9) : [];
      for (const v of near) {
        const k = key(v.ix, v.iz), e = v.e ?? { d: v.d0, b: v.b, w: v.w0, s: v.s0, p: BARE }, t = Math.max(0, 1 - v.d / R), o = { ...e };
        // lấp hay gọt vào biển: bờ mới nằm ở mép cọ
        if (salt && (b === 'fill' || b === 'reset') && e.q !== undefined) {
          this.shore(d, X, Z, R);
          if (v.d < R) { if (b === 'fill') Object.assign(o, { d: 0, w: false, s: WATER }); delete o.q; } else o.q = Math.min(e.q, v.d - R);
          if (b === 'fill') { if (!d.before.has(k)) d.before.set(k, v.e ?? null); T.set(v.ix, v.iz, o); continue; }
        }
        if (b === 'tide' && e.q !== undefined) continue;
        if ((b === 'river' || b === 'lake') && !e.w) delete o.q;
        if (b === 'river' || b === 'lake') this.dig(v, o, b === 'lake', pools);
        else if (b === 'tide') this.tide(v, o, t);
        else if (b === 'fill') { if (!this.fill(v, o, X, Z)) continue; }
        else if (b === 'paint') o.p = coat(e.p, this.soil, cover(v.d, R));
        else if (b === 'reset') {
          // trong cọ thì về đất gốc; ngoài rìa chỉ gọt bớt lớp tô để mép còn lại vẫn cong
          const c = cover(v.d, R), sum = e.p.reduce((x, y) => x + y, 0), keep = sum > 1 - c ? (1 - c) / sum : 1, w = T.origin(v.ix, v.iz, v.b);
          if (!v.e) continue;
          o.p = e.p.map((x) => x * keep);
          if (v.d < R) { o.d = w.y - v.b; o.w = w.w !== null; o.s = o.w ? v.b - w.w : WATER; if (Math.abs(o.d) > 0.6 && !w.sunk) o.d = 0; }
        }
        if (o.w && o.d > -o.s) o.w = false;
        if (!d.before.has(k)) d.before.set(k, v.e ?? null);
        const same = !o.p.some((x) => x > 0.02) && Math.abs(o.d - v.d0) < 0.004 && o.w === v.w0 && (!o.w || Math.abs(o.s - v.s0) < 0.004);
        if (b === 'reset' ? v.d < R && o.p.every((x) => x < 0.02) : b === 'fill' ? o.gone && !T.native.has(k) : same && !v.e) { T.set(v.ix, v.iz, null); if (!v.e) d.before.delete(k); continue; }
        T.set(v.ix, v.iz, o);
      }
    }
    if (d.shore) {
      shapeSea(T, d.shore, CELL, (ix) => ix * CELL < LAND.x0, (ix, iz, e) => { const k = key(ix, iz); if (!d.before.has(k)) d.before.set(k, e); });
      d.shore = null;
      d.box.expandByScalar(0.01);
    }
    T.flush(true);
    // vật đứng trên đất nhấp nhô theo: chỉ quanh chỗ vừa quét, và chỉ khi đất có đổi
    (d.fresh ??= new THREE.Box2()).union(new THREE.Box2(new THREE.Vector2(Math.min(from.x, g.x) - R - 1, Math.min(from.z, g.z) - R - 1), new THREE.Vector2(Math.max(from.x, g.x) + R + 1, Math.max(from.z, g.z) + R + 1)));
    if ((d.f = (d.f || 0) + 1) % 6 === 0 && ((b !== 'mesa' && b !== 'cut') || d.sink !== undefined || d.edits !== T.mesa.edits)) { d.edits = T.mesa.edits; if (this.map.settle(d.fresh)) d.moved = true; d.fresh = null; }
  }

  /** Biển: trong cọ là nước, quanh cọ là bãi cát dốc; shapeSea nặn lại đáy sau mỗi nét. */
  surf(near, d, X, Z) {
    const T = this.map.terrain, edge = this.size + BEACH;
    for (const v of near) {
      if (v.ix * CELL < LAND.x0) continue;      // ngoài đó là biển sẵn
      const k = key(v.ix, v.iz), e = v.e ?? { d: v.d0, b: v.b, w: v.w0, s: v.s0, p: BARE }, o = { ...e, p: coat(e.p, 3, cover(v.d, edge + 1.2)) };
      if (v.d < edge) {
        o.q = Math.max(e.q ?? 0, Math.min(FAR, edge - v.d));
        if (e.q === undefined) Object.assign(o, { d: 0, s: SEA, w: false });
      }
      if (!d.before.has(k)) d.before.set(k, v.e ?? null);
      T.set(v.ix, v.iz, o);
    }
    this.shore(d, X, Z, edge);
  }
  /** Xoá biển: chỉ lấp biển và trả bãi cát về cỏ, sông hồ trong cọ giữ nguyên. Biển ngoài cọ có bờ mới ở mép cọ; bãi cát còn sót thì tô thêm lần nữa. */
  dry(near, d, X, Z) {
    const T = this.map.terrain, R = this.size;
    if (X - R < LAND.x0) d.rim = true;
    for (const v of near) {
      const e = v.e, k = key(v.ix, v.iz);
      if (!e || (e.q === undefined && (e.w || e.d < -0.02 || !(e.p[3] > 0)))) continue;
      const c = cover(v.d, R), o = { ...e, p: e.p.map((x, i) => (i === 3 ? Math.min(x, 1 - c) : x)) };
      if (v.d < R) {
        if (e.q !== undefined) { Object.assign(o, { d: 0, w: false, s: WATER }); delete o.q; d.salt = true; }
      } else if (e.q !== undefined) o.q = Math.min(e.q, v.d - R);
      if (!d.before.has(k)) d.before.set(k, e);
      const clean = !T.native.has(k) && o.q === undefined && Math.abs(v.d0) < 0.004 && Math.abs(o.d) < 0.004 && o.p.every((c) => c < 0.02);
      T.set(v.ix, v.iz, clean ? null : o);
    }
    this.shore(d, X, Z, R + 2.5);
  }
  /** Ghi vùng biển cần nặn lại (chỉ số đỉnh). */
  shore(d, X, Z, r) {
    const a = [Math.floor((X - r) / CELL), Math.floor((Z - r) / CELL), Math.ceil((X + r) / CELL), Math.ceil((Z + r) / CELL)], o = d.shore;
    d.shore = o ? [Math.min(o[0], a[0]), Math.min(o[1], a[1]), Math.max(o[2], a[2]), Math.max(o[3], a[3])] : a;
  }

  /** Đắp núi cao h quanh (x, z), h = 0 là xoá. Kéo cọ thì các ngọn nối sát nhau, cao thấp lượn dần nên sống núi liền mạch. */
  mount(x, z, h) {
    const P = this.map.terrain.peaks, r = Math.max(h ? 3 : 1, this.size), last = this.drag.rock;
    if (last && Math.hypot(last.x - x, last.z - z) < r * 0.2) return;
    if (!h && !P.at(x, z) && ![0, 1, 2, 3, 4, 5, 6, 7].some((i) => P.at(x + Math.cos(i * 0.785) * r * 0.8, z + Math.sin(i * 0.785) * r * 0.8))) return;
    const b = this.map.terrain.land(x, z, this.drag.level + 0.6) ?? this.drag.level;
    P.add(this.drag.rock = { x, z, r, h: h * (h ? 0.9 + 0.1 * Math.sin(x * 0.16 + z * 0.21) : 1), b });
  }
  /** Các đỉnh nước đã vẽ trước nét này, để nét mới nối vào đúng mực nước. */
  wetSpots() {
    const out = [];
    if (this.brush === 'river' || this.brush === 'lake') for (const [k, e] of this.map.terrain.v) if (e.w) { const [x, z] = unkey(k); out.push([x * CELL, z * CELL, e.b - e.s]); }
    return out;
  }
  /** Đào lòng suối, hồ tại đỉnh v. Gần chỗ đã có nước thì mực nước dốc dần về mực nước đó. */
  dig(v, o, lake, pools) {
    const x = this.size + 0.35 - v.d, rim = 0.61;
    if (x <= 0) return;
    const T = this.map.terrain, want = v.b - this.water, n = T.nearWater(v.ix * CELL, v.iz * CELL, 9, pools), S = THREE.MathUtils.smoothstep;
    let y = want;
    if (n && Math.abs(n.y - want) < 3.6) y = THREE.MathUtils.lerp(n.y, want, S(n.d, 0, Math.min(9, Math.max(1.5, Math.abs(n.y - want) * 2.5))));
    // dốc bờ đều theo khoảng cách tới mép cọ, nên đường mép nước cong mượt chứ không gợn theo ô lưới
    const s = Math.max(0.05, v.b - y), bed = -(x < rim ? (s * x) / rim : s + Math.min(lake ? 1.1 : 0.53, (x - rim) * THREE.MathUtils.clamp(s / rim, 0.36, 0.9)));
    if (o.w) return void (o.d = Math.min(o.d, bed));      // đã là nước thì giữ mực nước, chỉ khơi sâu thêm
    o.d = Math.min(o.d, bed); o.s = s; o.w = o.d < -s;
    o.p = coat(o.p, 3, THREE.MathUtils.clamp((-o.d - s) * 2 + 0.6, 0, 1));
  }
  /** Lấp sông, hồ (vẽ thêm lẫn có sẵn) bằng đất phẳng ngang bờ; ngoài cọ chừa lại bờ dốc đều để mép nước còn lại cong mượt. */
  fill(v, o, X, Z) {
    const w = this.map.terrain.origin(v.ix, v.iz, v.b), flat = w.sunk || Math.abs(w.y - v.b) > 0.6 ? 0 : w.y - v.b;
    if (!(o.d < flat - 0.02)) return false;
    const x = v.d - this.size + 0.35, rim = 0.61, s = o.w ? o.s : Math.max(WATER, -o.d);
    const top = x <= 0 || this.sliver(v, X, Z) ? flat : x < rim ? flat - (s * x) / rim : flat - s - (x - rim) * THREE.MathUtils.clamp(s / rim, 0.36, 0.9);
    if (top <= o.d) return false;
    o.d = top;
    if (x < rim) o.p = o.p.map((c, i) => (i === 3 ? 0 : c));      // cát lòng sông
    o.gone = x <= 0 && !w.sunk && o.p.every((c) => c < 0.02);
    return true;
  }
  /** Ngoài cọ mà lòng sông chỉ còn một dải hẹp tới bờ bên kia: lấp nốt, kẻo sót vũng nước vụn. */
  sliver(v, X, Z) {
    const T = this.map.terrain, i = (v.ix * CELL - X) / v.d, j = (v.iz * CELL - Z) / v.d;
    for (let r = v.d + CELL; r < this.size + 2; r += 0.25) { const ix = Math.round((X + i * r) / CELL), iz = Math.round((Z + j * r) / CELL); if (T.corner(ix, iz, v.b) > v.b - 0.05) return true; }
    return false;
  }
  /** Nâng hạ mặt nước có sẵn (cũ lẫn mới) tới mực đang chọn; nước dâng thì tràn sang đỉnh thấp kề bên. */
  tide(v, o, t) {
    const T = this.map.terrain;
    let s = o.s;
    if (!o.w) {
      const y = T.level(v.ix, v.iz, v.b, null);
      if (y === null) return;
      s = v.b - y;
    }
    const f = THREE.MathUtils.smoothstep(t, 0, 0.5) * 0.35, to = Math.abs(s - this.water) < 0.01 ? this.water : THREE.MathUtils.lerp(s, this.water, f), under = -o.d - s;
    if (to === s && o.w) return;
    if (o.w && to > s) o.d = Math.min(o.d, -(to + Math.min(0.5, under)));      // nước hạ thì lòng cũng hạ theo, không trơ đáy
    if (-o.d > to) { o.w = true; o.s = to; }
  }

  // ------------------------------------------------------------ hoàn tác, lưu
  /** Chạy một thao tác và ghi vào danh sách hoàn tác. done = true: đã làm rồi, chỉ ghi. */
  run(op, done = false) {
    if (!done) op.do();
    this.undoList.push(op);
    if (this.undoList.length > 200) this.undoList.shift();
    this.redoList.length = 0;
    this.changed();
  }
  undo() { if (this.drag) return; const o = this.undoList.pop(); if (!o) return; o.undo(); this.redoList.push(o); this.changed(); this.selBoxSync(); }
  redo() { if (this.drag) return; const o = this.redoList.pop(); if (!o) return; o.do(); this.undoList.push(o); this.changed(); this.selBoxSync(); }
  changed() {
    this.buttons();
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => this.store(), 300);
  }
  async store() {
    clearTimeout(this.saveT);
    const ok = await this.map.save();
    if (ok) this.saved.textContent = `Đã lưu lúc ${new Date().toTimeString().slice(0, 8)}, chỉ trên máy này. Sang máy khác: "Tải bản đồ về" rồi "Mở file bản đồ" ở máy đó.`;
    else { this.saved.textContent = 'Chưa lưu được'; this.say('Trình duyệt không cho lưu. Hãy bấm "Tải bản đồ về" để giữ lại'); }
    return ok;
  }
  /** Nút Lưu: cất trên máy này, có khoá GitHub thì đẩy luôn lên web chung. */
  async saveNow() {
    if (!await this.store()) return;
    if (hasKey()) this.send(); else this.say('Đã lưu bản đồ trên máy này. Lần sau mở game vẫn còn');
  }
  async send(force = false) {
    if (this.sending) { this.again = true; return; }      // đang đẩy dở: xong thì đẩy tiếp bản mới nhất
    this.sending = true; this.upBox('Đang đẩy bản đồ lên web…');
    let text, ask = false;
    try { text = await publish(force) === 'trùng' ? 'Bản đồ trên web đã giống hệt bản này' : `Đã đẩy lên web lúc ${new Date().toTimeString().slice(0, 5)}. Vài phút nữa mọi người sẽ thấy`; this.say(text); } catch (e) {
      console.warn('đẩy bản đồ', e);
      ask = e.kind === 'khác bản'; text = e.kind ? e.message : 'Không đẩy được bản đồ lên web, bấm Lưu để thử lại';
      if (e.dead) dropKey();
      this.say(text);
    }
    this.sending = false; this.upBox(text, ask);
    if (this.again) { this.again = false; if (!ask) this.send(); }
  }
  /** Khung "đẩy lên web" dưới nút Lưu. text: tình hình; ask: cần bấm thêm để ghi đè bản trên web. */
  upBox(text, ask = false) {
    const row = h('div', 'row'), add = (t, f) => { const b = h('button', '', t); b.onclick = f; row.appendChild(b); };
    this.web.replaceChildren(h('div', 'note', text ?? (hasKey() ? 'Bấm Lưu là bản đồ tự lên web chung.' : 'Chưa tự đẩy lên web. Cần khoá GitHub, chỉ làm một lần.')), row);
    if (this.sending) return;
    if (ask) { add('Thay bản trên web', () => this.send(true)); add('Để sau', () => this.upBox()); return; }
    if (hasKey()) { add('Bỏ khoá GitHub', () => { dropKey(); this.upBox(); }); return; }
    const i = h('input'); i.onkeydown = i.onkeyup = (e) => e.stopPropagation(); Object.assign(i, { type: 'password', placeholder: 'Dán khoá GitHub vào đây', autocomplete: 'off' });
    add('1. Tạo khoá', () => open(MAKE, '_blank', 'noopener'));
    add('2. Dùng khoá', async () => { try { await setKey(i.value); this.upBox('Đã nhận khoá. Bấm Lưu để đẩy bản đồ lên web.'); } catch (e) { this.say(e.message); this.web.firstChild.textContent = e.message; } });
    this.web.append(i);
  }
  swap(data) {
    const old = JSON.parse(JSON.stringify(this.map)), set = (d) => { this.select(null); this.map.load(d); this.syncMarks(); this.spots.sync(); this.setTab(this.tab); };
    this.run({ do: () => set(data), undo: () => set(old) });
    // các thao tác cũ trỏ tới vật đã bị thay: chỉ giữ lại bước vừa rồi
    this.undoList = this.undoList.slice(-1); this.buttons();
  }
  async clearAll() { this.swap(await baseMap()); this.say('Đã trả bản đồ về như ban đầu'); }
  download() {
    const a = h('a'), url = URL.createObjectURL(new Blob([JSON.stringify(pack(this.map.toJSON()))], { type: 'application/json' }));
    a.href = url; a.download = 'ban_do_chuong_1.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.say('Đã tải ban_do_chuong_1.json');
  }

  // ------------------------------------------------------------ phím
  key(e) {
    const c = e.code, ctrl = e.ctrlKey || e.metaKey;
    if (c === 'F2') { e.preventDefault(); if (!e.repeat) this.exit(); return; }
    if (ctrl) {
      if (c === 'KeyZ') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); } else if (c === 'KeyY') { e.preventDefault(); this.redo(); } else if (c === 'KeyD') { e.preventDefault(); this.duplicate(); } else if (c === 'KeyS') { e.preventDefault(); this.saveNow(); }
      return;
    }
    this.keys.add(c);
    const k = e.shiftKey ? -1 : 1, arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c];
    if (arrow && this.nudging) { e.preventDefault(); this.nudge(arrow[0] * mirror.k, arrow[1], e.shiftKey ? 1 : 0.25); return; }
    if (c === 'KeyR') this.turn(k);
    else if (c === 'KeyG' && this.tab === 'pick') this.carry();
    else if (c === 'Equal' || c === 'NumpadAdd') this.grow(1);
    else if (c === 'Minus' || c === 'NumpadSubtract') this.grow(-1);
    else if (c === 'PageUp') this.lift(1);
    else if (c === 'PageDown') this.lift(-1);
    else if (c === 'Delete' || c === 'Backspace') this.del();
    else if (c === 'BracketLeft' || c === 'BracketRight') { const wide = this.tab === 'height', b = wide ? this.height : this.tab === 'trees' ? this.trees : this, by = wide ? 2 : 0.5; b.size = THREE.MathUtils.clamp(b.size + (c === 'BracketLeft' ? -by : by), wide ? 6 : b === this ? 0.5 : 1, wide ? 90 : 30); if (b !== this || this.tab === 'land') b.sizeUi(); }
    else if (c === 'Home') { this.yaw = 0; this.pitch = 0.72; }
    else if (c === 'Escape') { if (this.townMove) this.dropTown(); else if (this.drag?.carry) this.dropCarry(); else if (this.ghost) { this.setGhost(null); this.cards.forEach(([, x]) => x.classList.remove('on')); } else this.select(null); }
    else if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].includes(c)) this.setTab(['pick', 'place', 'land', 'trees', 'mobs', 'zones', 'height'][+c[5] - 1]);
    else return;
    e.preventDefault();
  }
}
export { CELL };
