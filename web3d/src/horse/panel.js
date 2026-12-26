// Bảng ngựa, cùng khung với menu game (ch1/gameMenu.js): thẻ gỗ bên trái, giấy da giữa màn, cột phải là con ngựa đang xem.
// Mở từ mục Ngựa trong menu, từ người giữ ngựa ở các khu chuồng (chỉ ở đó mới đổi, thả ngựa), từ người ghi danh ở trường đua, và để đọc kết quả sau cuộc đua.
import { tree } from '../ch1/gd.js';
import { menuCss } from '../ch1/gameMenu.js';
import { SaveManager } from '../ch1/saveManager.js';
import { BASE } from '../materials.js';
import { BRUSH, COATS, FEED, MAX_OWN, RARES, STABLES, TIERS, TRACKS, TRAITS, WHEN, bondName, bonus, cheers } from './data.js';
import { spotOf } from './herds.js';
import { clock } from './race.js';
import { portrait } from './sprite.js';
import { addBond, addFeed, ateOne, brush, brushLeft, current, feed, feedsLeft, find, freshNames, g, release, s, save, stable, wonAt } from './store.js';

const U = `${BASE}ui/menu/`, CSS = menuCss.replaceAll('#gm', '#horses') + /* css */`
#horses { display: block; background: linear-gradient(90deg, #0d0905c0, #0d090590); box-shadow: 0 0 0 600px #0d0905a8; }
#horses .rows { height: 124px; } #horses .row { height: 15px; line-height: 15px; align-items: center; padding-left: 12px; } #horses .row .b { color: #6b4a2b; } #horses .row.can .b { color: #3f6a1c; font-weight: 600; } #horses .row.me { background: #cc943833; } #horses .row.me .a { color: #80331a; font-weight: 600; }
#horses .cut { height: 1px; margin: 3px 6px 3px 10px; background: #9e753880; }
#horses .detail b { color: #452914; } #horses .detail em { font-style: normal; color: #3f6a1c; font-weight: 600; } #horses .detail i { font-style: normal; color: #a3281a; }
#horses .pic { left: 4px; top: 33px; width: 114px; height: 88px; background: linear-gradient(#8fb0b8 0 52%, #7c9556 52%); border: 1px solid #9e7538; overflow: hidden; } #horses .pic canvas { left: 0; bottom: 4px; width: 114px; height: 108px; image-rendering: pixelated; }
#horses .who { left: 7px; top: 126px; font-size: 9px; color: #f2d48c; white-space: nowrap; } #horses .sub { left: 7px; top: 138px; font-size: 7px; line-height: 9px; color: #dbccad; width: 112px; }
#horses .gauge { left: 7px; width: 108px; font-size: 7px; color: #dbccad; display: flex; } #horses .gauge b { margin-left: auto; font-weight: 400; color: #f2ebdb; } #horses .meter { left: 7px; width: 106px; height: 4px; background: #000b; } #horses .meter div { position: absolute; left: 0; top: 0; height: 4px; } #horses .meter .top { background: #ffffff2e; }
`;
const bar = (y, name, v, top, c, text) => `<div class="r gauge ol" style="top:${y}px">${name}<b>${text ?? Math.floor(v)}</b></div><div class="r meter" style="top:${y + 10}px"><div class="top" style="width:${top}%"></div><div style="width:${v}%;background:${c}"></div></div>`;

export class Panel {
  /** track: đang ở bàn ghi danh; stable: đang ở khu chuồng ngựa; race: cuộc đua vừa xong, chờ xem kết quả. */
  constructor(H, { track = null, race = null, stable: at = null }) {
    this.H = H; this.track = track; this.at = at; this.race = race; this.row = 0; this.said = ''; tree.paused = true;
    this.seen = current()?.id ?? null;
    this.tabs = race ? [['kết quả', 'Kết quả'], ['lại', 'Đua lại'], ['đóng', 'Rời đường đua']] : at ? [['ngựa', 'Đổi ngựa'], ['chợ', 'Đồ ăn'], ['hiếm', 'Ngựa hiếm'], ['đóng', 'Rời chuồng']]
      : track ? [['đua', 'Ghi danh'], ['ngựa', 'Ngựa của tôi'], ['chợ', 'Đồ ăn'], ['đóng', 'Rời quầy']]
        : [['ngựa', 'Ngựa của tôi'], ['chuồng', 'Khu chuồng'], ['hiếm', 'Ngựa hiếm'], ['sử', 'Trường đua'], ['đóng', 'Đóng']];
    this.tab = 0;
    if (!document.getElementById('horses-css')) { const st = document.createElement('style'); st.id = 'horses-css'; st.textContent = CSS; document.head.appendChild(st); }
    const ui = H.ch.hud.ui, el = this.el = document.createElement('div'); el.id = 'horses';
    el.innerHTML = `<div class="r left"><div class="r ol" style="left:10px;top:3px;font-size:11px;color:#f2d48c">${at ? 'Chuồng ngựa' : race || track ? 'Trường đua' : 'Ngựa'}</div><div class="line" style="left:6px;top:19px;width:110px;height:1px"></div>
        ${this.tabs.map(([, n], i) => `<div class="tab" data-i="${i}" style="top:${26 + i * 21}px"><img src="${U}tab.png"><span class="ol">${n}</span></div>`).join('')}</div>
      <div class="r right"><img src="${U}coin.png" style="left:9px;top:12px"><div class="r s9 ol gold" style="left:22px;top:9px;white-space:nowrap"></div><div class="line" style="left:6px;top:27px;width:110px;height:1px"></div><div class="side"></div></div>
      <div class="pane">${[[0, 0, 1, 1], [224, 0, -1, 1], [0, 224, 1, -1], [224, 224, -1, -1]].map(([x, y, a, b]) => `<img src="${U}corner.png" style="left:${x}px;top:${y}px;transform-origin:0 0;transform:scale(${a},${b})">`).join('')}
        <div class="title"></div><div class="line" style="left:12px;top:21px;width:200px;height:1px;opacity:.7"></div><div class="rows"></div><img class="rhand" src="${U}hand.png"><div class="line" style="left:12px;top:150px;width:200px;height:1px;opacity:.6"></div><div class="detail"></div></div>
      <div class="r foot"><div class="d ol"></div><div class="h ol">W/S: Chọn&ensp;A/D: Đổi mục&ensp;F: Làm&ensp;Esc: Đóng</div></div>`;
    ui.root.insertBefore(el, ui.el.fade);
    this.$ = (q) => el.querySelector(q);
    [...el.querySelectorAll('.tab')].forEach((d, i) => { d.onclick = () => this.go(i); });
    el.oncontextmenu = (e) => { e.preventDefault(); this.quit(); };
    for (const ev of ['mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation());
    // đứng trước mọi phím của game cho tới khi đóng bảng
    addEventListener('keydown', this.onKey = (e) => { e.stopImmediatePropagation(); if (e.code !== 'F5' && e.code !== 'F12') e.preventDefault(); this.key(e); }, true);
    const wave = () => { if (!this.el.isConnected) return; const r = this.$('.row.sel'), h = this.$('.rhand'); h.style.display = r ? '' : 'none'; if (r) h.style.transform = `translate(${3 + Math.sin(performance.now() / 160)}px, ${26 + r.offsetTop + 3}px)`; requestAnimationFrame(wave); };
    this.draw(); wave();
  }
  get id() { return this.tabs[this.tab][0]; }
  go(i) { const id = this.tabs[i][0]; if (id === 'đóng') { this.quit(); return; } if (id === 'lại') { this.close(); this.H.leave(true); return; } this.tab = i; this.row = 0; this.said = ''; this.draw(); }

  // ------------------------------------------------------------ nội dung từng mục: {title, rows: [{a, b, on, act, note, cut, me}]}
  build() { return { đua: () => this.desk(), ngựa: () => this.mine(), chợ: () => this.shop(), sử: () => this.record(), chuồng: () => this.places(), hiếm: () => this.rumours(), 'kết quả': () => this.result() }[this.id](); }
  desk() {
    const t = this.track, h = current(), gold = SaveManager.gold(), best = g(`best/${t.id}`, 0);
    return { title: t.name, rows: TIERS.map((q, i) => {
      const lock = this.H.locked(t, i), poor = gold < q.fee, pay = q.prize.map((p) => Math.round((p * t.gold) / 5) * 5);
      return { a: `${wonAt(t.id) > i ? '★ ' : ''}${q.name}`, b: lock ? 'chưa mở' : `${q.fee} vàng`, on: !!h && !lock && !poor, act: () => { this.close(); this.H.start(t, q); },
        note: `<b>${q.name}</b> · ${t.laps} vòng, ${Math.round((this.H.course(t).L * t.laps) / 10) * 10} m\n${lock ? `<i>Thắng ${TIERS[i - 1].name} ở đây để mở hạng này.</i>` : q.note}\nThưởng: <em>nhất ${pay[0]}, nhì ${pay[1]}, ba ${pay[2]} vàng</em>${best ? `\nKỷ lục của bạn: ${clock(best)}` : ''}`,
        say: !h ? 'Chưa có ngựa để đua.' : lock ? '' : poor ? `Còn thiếu ${q.fee - gold} vàng.` : `F: Nộp ${q.fee} vàng, đua bằng ${h.name}` };
    }) };
  }
  mine() {
    const l = stable(), cur = current(), h = find(this.seen) ?? cur, { at } = this, out = [], near = !!h && (!!at || h === cur);      // ở ngoài thì chỉ con đang dùng ở bên cạnh
    for (const q of l) out.push({ a: q.name, b: q === cur ? 'đang dùng' : at ? `${Math.floor(q.speed)} / ${Math.floor(q.stam)}` : 'ở chuồng', see: q.id, on: !!at && q !== cur, can: q === cur, act: () => { this.H.swap(at, q); this.said = `${at.keeper.name} dắt ${q.name} ra cho bạn.`; this.draw(); }, note: `<b>${q.name}</b>, ngựa ${COATS[q.coat].name.toLowerCase()}. ${TRAITS[q.trait].name}: ${TRAITS[q.trait].note}.\nĐã đua ${q.races} trận, thắng ${q.wins}. Đã đi cùng nhau ${((q.ran ?? 0) / 1000).toFixed(1).replace('.', ',')} km.`, say: q === cur ? 'Ngoài đường ấn R để gọi nó tới' : at ? 'F: Đổi sang con này' : 'Muốn đổi ngựa thì tới khu chuồng của thành, trấn, làng gần nhất.' });
    if (h) {
      for (const [k, f] of Object.entries(FEED)) out.push({ cut: k === 'carrot', a: `Cho ${h.name} ăn ${f.name.toLowerCase()}`, b: `còn ${feed(k)}`, on: near && feed(k) > 0 && feedsLeft(h) > 0 && h.bond < 100, act: () => { addFeed(k, -1); ateOne(h); const n = addBond(h, f.bond); this.said = `${h.name} nhai rau ráu. Thân thiết +${n}.`; this.draw(); }, note: `Mỗi con ăn được ba lần một ngày, hôm nay còn ${feedsLeft(h)} lần.\nCà rốt mọc ngoài đồng, quanh ruộng rau; chuồng ngựa và trường đua có bán.`, say: !near ? `${h.name} đang ở chuồng.` : !feed(k) ? 'Hết rồi.' : feedsLeft(h) ? 'F: Cho ăn' : 'Hôm nay nó no rồi.' });
      out.push({ a: `Chải lông cho ${h.name}`, b: `còn ${brushLeft(h)} lần`, on: near && brushLeft(h) > 0 && h.bond < 100, act: () => { const n = brush(h); this.said = `${h.name} lim dim mắt. Thân thiết +${n}.`; this.draw(); }, note: `Mỗi ngày chải được ${BRUSH.day} lần. Cưỡi nó đi nhiều cũng thân thêm.\nCàng thân thì tốc độ, thể lực càng tăng, gặp quái cũng sợ chậm hơn.`, say: !near ? `${h.name} đang ở chuồng.` : brushLeft(h) ? 'F: Chải lông' : 'Hôm nay lông nó mượt rồi.' });
      out.push({ a: 'Đổi tên', b: '', on: true, act: () => { h.name = freshNames(1)[0] ?? h.name; save(); this.said = `Từ nay gọi nó là ${h.name}.`; this.draw(); }, note: 'Mỗi lần ấn là một tên khác.', say: 'F: Đổi tên khác' });
      if (at) out.push({ a: this.sure === h.id ? `Thả ${h.name} thật chứ?` : 'Thả về đồng cỏ', b: '', on: true, act: () => { if (this.sure !== h.id) { this.sure = h.id; this.said = 'Ấn F lần nữa để thả.'; this.draw(); return; } if (this.H.riding.on && this.H.riding.rec === h) this.H.riding.dismount(true); this.H.riding.sendAway(); release(h.id); this.seen = null; this.row = 0; this.said = `${h.name} ngoái lại nhìn rồi phi về phía đồng cỏ.`; this.draw(); }, note: h.lead ? 'Nó sẽ về lại chỗ cũ. Muốn có nó thì phải bắt lại từ đầu.' : 'Thả đi là không lấy lại được.', say: 'F: Thả' });
    }
    return { title: `${at ? at.name : 'Ngựa của tôi'} · ${l.length}/${MAX_OWN}`, rows: out, empty: 'Bạn chưa có con ngựa nào.\n\nNgựa hoang gặm cỏ ngoài các đồng cỏ, gần nhất là Đồi Cỏ phía bắc Peacehaven. Lại gần thật nhẹ: nó cúi xuống ăn thì bước, nó ngẩng đầu nhìn thì đứng im. Sát bên rồi thì nhảy lên lưng.' };
  }
  shop() { return { title: 'Đồ ăn cho ngựa', rows: Object.entries(FEED).map(([k, f]) => ({ a: f.name, b: `${f.price} vàng`, on: SaveManager.gold() >= f.price, act: () => { SaveManager.add_gold(-f.price); addFeed(k, 1); this.H.h._play_sfx('clang', -10, 1.4); this.H.h._sync_hud(); this.said = `Đã mua. Trong túi có ${feed(k)}.`; this.draw(); }, note: `<b>${f.name}</b> · trong túi có ${feed(k)}\nThân thiết <em>+${f.bond}</em> khi cho ngựa nhà ăn.\nChìa ra trước mặt ngựa hoang thì nó bớt sợ và tự lại gần, lúc thuần cũng ${k === 'apple' ? 'dễ hơn nhiều' : 'dễ hơn'}.`, say: SaveManager.gold() >= f.price ? 'F: Mua một' : 'Không đủ vàng.' })) }; }
  record() { return { title: 'Các trường đua', rows: TRACKS.map((t) => { const w = wonAt(t.id), b = g(`best/${t.id}`, 0); return { a: t.name, b: w ? '★'.repeat(w) : 'chưa thắng', on: false, plain: true, note: `<b>${t.name}</b>\nỞ ${t.where}. ${t.laps} vòng${t.logs ? ', có thân cây phải nhảy' : ''}.\n${w ? `Đã thắng ${TIERS[w - 1].name}.` : 'Chưa thắng hạng nào.'}${b ? ` Kỷ lục: ${clock(b)}.` : ''}`, say: '' }; }) }; }
  places() { return { title: 'Các khu chuồng ngựa', rows: STABLES.map((t) => ({ a: t.name.replace('Chuồng Ngựa ', ''), b: g(`stay/${t.id}`, false) ? 'đã ghé' : 'chưa ghé', on: false, plain: true, note: `<b>${t.name}</b>\nỞ ${t.where}.\nChỗ gửi và đổi ngựa, có bán cà rốt với táo. Cả ${MAX_OWN} con của bạn gửi ở chuồng nào cũng lấy ra được.`, say: '' })) }; }
  /** Tin ngựa hiếm: người giữ ngựa biết nó đang ở đâu, ra ngoài thì chỉ nhớ tin nghe được lần cuối. */
  rumours() {
    return { title: 'Ngựa hiếm', rows: RARES.map((r) => {
      const mine = stable().find((h) => h.herd === r.id), now = g(`at/${r.id}`, 0), [, , where] = spotOf(r), { coat, speed, stam } = r.lead;
      if (this.at) s(`heard/${r.id}`, now);
      const heard = g(`heard/${r.id}`, -1), news = heard < 0 ? 'Hỏi người giữ ngựa ở các khu chuồng xem nó hay về đâu.' : heard !== now ? '<i>Nó đã bỏ chỗ cũ. Hỏi lại người giữ ngựa.</i>' : `Người ta thấy nó ở <em>${where}</em>.`;
      return { a: r.name, b: mine ? 'của bạn' : `${speed} / ${stam}`, me: !!mine, coat, on: false, plain: true, note: `<b>${r.name}</b>, ngựa ${COATS[coat].name.toLowerCase()}. ${r.tale}\n${mine ? '<em>Đang ở trong chuồng của bạn.</em>' : `${news}${r.when ? ` Nó ${WHEN[r.when]}.` : ''}\nChỉ ăn táo. Làm nó hoảng là nó bỏ đi chỗ khác.`}`, say: '' };
    }) };
  }
  result() {
    const { race } = this, G = race.gain, l = race.table(), n = race.place_;
    const gain = [G.money ? `<em>+${G.money} vàng</em>` : 'Không có thưởng', G.speed && `tốc độ <em>+${G.speed}</em>`, G.stam && `thể lực <em>+${G.stam}</em>`, G.bond && `thân thiết <em>+${G.bond}</em>`].filter(Boolean).join(', ');
    const more = [G.record && `Kỷ lục mới của bạn: ${clock(race.me.done)}!`, G.first && race.tier !== TIERS[2] && `Đã mở ${TIERS[TIERS.indexOf(race.tier) + 1].name} ở đây.`, G.crown && '<b>Vô địch cả bốn trường đua! Thưởng thêm 1500 vàng.</b>'].filter(Boolean).join('\n');
    return { title: `${race.track.name} · ${n === 1 ? 'Về nhất!' : `Về thứ ${n}`}`, rows: l.map((q, i) => ({ a: `${i + 1}. ${q.name}${q.horse ? ` và ${q.horse}` : ''}`, b: clock(q.time), me: q.me, on: false, plain: true })), note: `${gain}.\n${more}` };
  }

  draw() {
    const { title, rows, empty, note } = this.data = this.build(), l = this.items = rows;
    this.row = Math.max(0, Math.min(this.row, l.length - 1));
    [...this.el.querySelectorAll('.tab')].forEach((d, i) => { d.classList.toggle('sel', i === this.tab); d.firstChild.src = `${U}tab${i === this.tab ? '_sel' : ''}.png`; });
    this.$('.gold').textContent = `${SaveManager.gold()} Vàng`; this.$('.title').textContent = title;
    this.$('.rows').innerHTML = l.map((r, i) => `${r.cut ? '<div class="cut"></div>' : ''}<div class="row ${i === this.row && !note ? 'sel' : ''} ${r.me ? 'me' : ''} ${r.on || r.can ? 'can' : r.plain ? '' : 'off'}" data-i="${i}"><div class="a">${r.a}</div><div class="b">${r.b}</div></div>`).join('') || `<div class="detail" style="top:4px;height:118px">${empty ?? ''}</div>`;
    for (const d of this.el.querySelectorAll('.row')) { d.onmouseenter = () => { if (this.row !== +d.dataset.i) { this.row = +d.dataset.i; this.said = ''; this.draw(); } }; d.onclick = () => this.act(); }
    const r = l[this.row], sel = this.$('.row.sel'), box = this.$('.rows');
    if (sel) box.scrollTop = Math.max(0, sel.offsetTop - 100);
    if (r?.see) this.seen = r.see;
    this.$('.pane > .detail').innerHTML = note ?? r?.note ?? ''; this.$('.foot .d').textContent = this.said || r?.say || '';
    this.side(r);
  }
  /** Cột phải: hình và ba chỉ số; phần mờ của thanh là mức cao nhất luyện tới được. */
  side(r) {
    const more = (v, n) => `${Math.floor(v)}${n ? ` <em style="font-style:normal;color:#9fe07a">+${n}</em>` : ''}`;
    const h = (this.id === 'ngựa' && find(this.seen)) || this.race?.rec || current(), box = this.$('.side');
    if (r?.coat) { box.innerHTML = `<div class="r pic"></div><div class="r who ol">${r.a}</div><div class="r sub ol">${COATS[r.coat].name}</div>`; this.$('.pic').append(portrait(r.coat, false)); return; }
    if (!h) { box.innerHTML = '<div class="r sub ol" style="top:36px">Chưa có ngựa.</div>'; return; }
    box.innerHTML = `<div class="r pic"></div><div class="r who ol">${h.name}</div><div class="r sub ol">${COATS[h.coat].name} · ${TRAITS[h.trait].name}</div>${bar(153, 'Tốc độ', h.speed, h.maxSpeed, '#e0a83c', more(h.speed, bonus(h)))}${bar(172, 'Thể lực', h.stam, h.maxStam, '#5cc75c', more(h.stam, bonus(h)))}${bar(191, 'Thân thiết', h.bond, 100, '#e2574a', `${Math.floor(h.bond)} · ${bondName(h.bond)}`)}<div class="r sub ol" style="top:213px">Cổ vũ được ${cheers(h)} lần mỗi cuộc đua</div>`;
    this.$('.pic').append(portrait(h.coat));
  }
  act() { const r = this.items[this.row]; if (this.id === 'kết quả') { this.quit(); return; } if (r?.on) r.act(); }
  key(e) {
    const n = this.items.length, c = e.code, dy = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[c], dx = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c];
    if (dy && n) { this.row = (this.row + dy + n) % n; this.said = ''; this.sure = null; this.draw(); } else if (e.repeat) return;
    else if (dx && !this.race) this.go((this.tab + dx + this.tabs.length - 1) % (this.tabs.length - 1));
    else if (c === 'Escape' || c === 'KeyR') this.quit();
    else if (c === 'KeyF' || c === 'Enter' || c === 'Space') this.act();
  }
  quit() { const { race } = this; this.close(); if (race) this.H.leave(false); }
  close() { removeEventListener('keydown', this.onKey, true); if (!this.el.isConnected) return; this.el.remove(); tree.paused = false; }
}
