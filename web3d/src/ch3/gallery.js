// Xem lại các cảnh phim của Chương 3 và Chương 4 mà không phải chơi tới (mở bằng ?xem hoặc mục "Xem lại cảnh phim" ở màn hình đầu). Bản lưu của người chơi không bị đụng tới (SaveManager.frozen).
// Mỗi cảnh dựng đúng tiến độ của nó rồi gọi chính hàm diễn trong game; phần đánh nhau được bỏ qua (c.show), câu Kael chọn thì chọn sẵn theo mục đã bấm.
import { SaveManager as S } from '../ch1/saveManager.js';
import { folkClip, lampsLit, rescue, SCOUT, HUT } from './opening.js';
import { CAMP, courtClip } from './court.js';
import { GARDEN, POST, WEAVER, gardenClip } from './garden.js';
import { AT, choose, to } from './quest.js';
import { CLIPSC } from './chains/index.js';
import { CLIPS4, ready4 } from '../ch4/clips.js';

const flag = (k, v) => S.set_flag(k, v), crystal = () => flag('mq01_outcome', 'DESTROYED_CRYSTAL'), arm = () => flag('mq01_outcome', 'SACRIFICED_SELF'), stone = () => flag('dawn_woods_state', 'DYING_ROT');
const garden = (name) => (c) => gardenClip[name](c), court = (name) => (c) => courtClip[name](c), room = (zone, x, z) => async (c) => { await c.enter(zone); const o = c.h.ZONE_OFFSETS[zone], p = c.h._player.position; p.x = o.x + x; p.z = o.z + z; };
const spot = (p, dx, dz) => (c) => { const q = typeof p === 'function' ? p(c) : p; return c.carry(q.x + dx, q.z + dz); }, throne = room('elf_throne', 0, 2);
/** t: tên cảnh, sub: các kiểu [nút, câu Kael chọn, chuẩn bị], at: chặng, go: tới chỗ diễn, run: hàm diễn. */
const CLIPS = [
  { t: 'Mồi lửa của mẹ Eiran', at: AT.mồi, go: spot((c) => c.folk('Trưởng làng Hobart'), 1, 1.6), run: (c) => folkClip.hobart(c), sub: [['Nói tên Pip', 0, () => S.s('ch3/nan', true)], ['Để Eiran nhận tội', 0, (c) => { S.s('ch3/nan', false); S.add('kael_status/gold', 500); }]] },
  { t: 'Giọt máu gửi theo sương', at: AT.mang, go: spot(HUT, 1.6, 4.6), run: (c) => folkClip.eiran(c), sub: [['Xem', 0, () => choose('pip', 'PAID')], ['Tay Kael đã mục', 0, () => { choose('pip', 'PAID'); arm(); }]] },
  { t: 'Ba ngọn đèn cháy', at: AT.đèn, go: spot({ x: 200, z: -489 }, 0, 0), run: (c) => c.scene(() => lampsLit(c)) },
  { t: 'Nhóm trinh sát trong sương', at: AT.sương, go: spot(SCOUT, 1.4, 7), run: (c) => rescue(c), sub: [['Đuổi theo tên orc', 0], ['Ở lại với Taniel', 1]] },
  { t: 'Kael đứng trước vua Elf', at: AT.thành, go: throne, run: court('king'), sub: [['Xem', 0], ['Từng đập vỡ kết giới', 0, crystal], ['Tay Kael đã mục', 0, arm], ['Rừng phía nam đã chết', 0, stone]] },
  { t: 'Trại của Bertram', at: AT.rìu, go: spot(CAMP, 1.6, 3), run: court('bertram'), sub: [['Đuổi họ đi', 0], ['Cho họ ở lại', 1]] },
  { t: 'Cuốn sách ăn ký ức', at: AT.sách, go: room('elf_library', 0.6, 0.6), run: court('oriel'), sub: [['Ký ức của Kael', 0], ['Ký ức của Oriel', 1]], set: () => choose('camp', 'SHELTERED') },
  { t: 'Sa bàn giữa đêm', at: AT.họp, go: throne, run: court('king'), sub: [['Dựng rào', 0], ['Để cầu trống', 1], ['Đủ mọi món nợ', 1, () => { crystal(); stone(); choose('camp', 'SHELTERED'); }]] },
  { t: 'Ba nghìn ngọn đuốc', at: AT.cầu, night: true, run: (c) => c.battle.showOnly('intro'), sub: [['Đã dựng rào', 0, () => choose('moss', 'BARRED')], ['Để cầu trống', 0, () => choose('moss', 'OPEN')]] },
  { t: 'Ghazrak Nanh Gãy', at: AT.cầu, night: true, run: (c) => c.battle.showOnly('duelScene'), sub: [['Bertram ra cầu', 0, () => choose('camp', 'SHELTERED')], ['Lá cờ của hắn', 0, () => choose('camp', 'EXPELLED')]] },
  { t: 'Phép của Vua Caelor', at: AT.cầu, night: true, run: (c) => c.battle.showOnly('spell') },
  { t: 'Buổi sáng tóc trắng', at: AT.sáng, go: throne, run: court('king'), sub: [['Cái rìu', 0, () => choose('camp', 'SHELTERED')], ['Cái áo', 0, () => choose('camp', 'EXPELLED')]] },
  { t: 'Seraphina rời cổng đông', at: AT.tiễn, go: spot((c) => c.city(99, 1.6), 2, 1.4), run: court('farewell') },
  { t: 'Phụ: cái cây chưa tới đầu gối', at: AT.thành, go: spot(GARDEN, 2.4, 3.2), run: garden('ilvaine') },
  { t: 'Phụ: gò đất ở Chốt Gác Cũ', at: AT.thành, go: spot(POST, 1.6, 2.4), run: garden('mound'), set: () => gardenClip.to('cây', 1) },
  { t: 'Phụ: người đan giỏ', at: AT.thành, go: spot(WEAVER, 1.4, 6), run: garden('weaver'), sub: [['Về gặp mẹ', 0], ['Chưa từng gặp', 1]], set: () => gardenClip.to('cây', 2) },
  { t: 'Phụ: ở Vườn Tên', at: AT.thành, go: spot(GARDEN, 2.4, 3.2), run: garden('ilvaine'), sub: [['Người con trở về', 0, () => S.s('ch3/faelar', 'BACK')], ['Lời nói dối', 0, () => S.s('ch3/faelar', 'DEAD')]], set: () => gardenClip.to('cây', 3) },
  { t: 'Phụ: mũi tên lông xanh', at: AT.thành, go: spot((c) => c.city(-30, 30), -1.4, 2), run: garden('theron'), sub: [['Bắt ông ta đọc', 0], ['Giữ kín', 1]], set: () => gardenClip.to('tên', 1) },
  { t: 'Phụ: đọc tên trong đêm', at: AT.thành, night: true, go: spot(POST, 1.7, 3.2), run: garden('rise'), sub: [['Theron tự đọc', 0, () => S.s('ch3/theron', 'GRAVE')], ['Kael đọc một mình', 0]], set: () => gardenClip.to('vườn', 1) },
  { t: 'Phụ: mười hai hạt bạc', at: AT.thành, go: spot(GARDEN, -2, 3.8), run: garden('plant'), sub: [['Trồng trong vườn', 0], ['Trồng ở chốt gác', 1]], set: () => gardenClip.to('vườn', 2) },
  ...CLIPSC,
];
const ALL = [...CLIPS.map((q) => ({ ...q, ch: 3 })), ...CLIPS4.map((q) => ({ ...q, ch: 4 }))];
const CSS = `#gal { position: fixed; font-family: Segoe UI, Noto Sans, sans-serif; inset: 0; pointer-events: auto; background: #080b0e; color: #ece3cd; padding: 26px 34px; box-sizing: border-box; overflow: auto; z-index: 40; }
#gal h2 { font-size: 25px; margin: 0 0 4px; font-weight: 600; } #gal h3 { font-size: 17px; margin: 14px 0 4px; font-weight: 600; color: #d9c48e; } #gal p { margin: 0 0 14px; font-size: 15px; color: #b7ae98; }
#gal .r { display: flex; align-items: center; gap: 8px; padding: 4px 0; flex-wrap: wrap; max-width: 900px; } #gal .r b { width: 246px; font-size: 16px; font-weight: 500; }
#gal button { font: inherit; font-size: 15px; color: #ece3cd; background: rgba(236,227,205,.08); border: 1px solid rgba(236,227,205,.28); border-radius: 4px; padding: 4px 12px; cursor: pointer; } #gal button.sel { background: #d9c48e; color: #17150f; border-color: #d9c48e; }
#gal-hint { position: fixed; font-family: Segoe UI, Noto Sans, sans-serif; pointer-events: none; right: 18px; top: 12px; font-size: 14px; color: #cfc7b2; opacity: .7; z-index: 39; } #c1.gal > * { visibility: hidden; }`;

export class Gallery {
  constructor(ch) {
    this.ch = ch; this.c = ch.ch3; this.ui = ch.g.ui; this.row = this.col = 0; const st = this.css = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const el = this.el = document.createElement('div'); el.id = 'gal'; el.innerHTML = '<h2>Xem lại cảnh phim</h2><p>Chọn một cảnh rồi ấn Enter hoặc bấm chuột. Đang xem thì ấn Esc để dừng.</p>';
    this.btn = ALL.map((q, r) => { if (q.ch !== ALL[r - 1]?.ch) { const t = document.createElement('h3'); t.textContent = `Chương ${q.ch}`; el.append(t); } const d = document.createElement('div'); d.className = 'r'; d.innerHTML = `<b>${q.t}</b>`; el.append(d); return (q.sub ?? [['Xem', 0]]).map(([t], i) => { const b = document.createElement('button'); b.textContent = t; b.onmouseenter = () => this.pick(r, i); b.onclick = () => this.play(r, i); d.append(b); return b; }); });
    { const d = document.createElement('div'); d.className = 'r'; const b = document.createElement('button'); b.textContent = 'Quay về màn hình đầu'; b.onmouseenter = () => this.pick(ALL.length, 0); b.onclick = () => this.quit(); d.append(b); el.append(d); this.btn.push([b]); }
    this.hint = document.createElement('div'); this.hint.id = 'gal-hint'; this.hint.textContent = 'Esc: dừng cảnh';
    addEventListener('keydown', this.on = (e) => this.key(e), true); this.open();
  }
  get still() { return this.listing ? !this.warm : !!this.c.show?.fast; }
  get listing() { return !!this.el.parentNode; }
  open() { this.ch.host._cinematic_lock = true; this.ui.hideDialog(); this.hint.remove(); this.ch.hud.el.classList.add('gal'); document.body.append(this.el); this.pick(this.row, this.col); }
  pick(r, c) { this.row = (r + this.btn.length) % this.btn.length; const l = this.btn[this.row]; this.col = Math.max(0, Math.min(l.length - 1, c)); for (const b of this.btn.flat()) b.classList.remove('sel'); l[this.col].classList.add('sel'); l[this.col].scrollIntoView({ block: 'nearest' }); }
  key(e) {
    const k = e.code, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!this.listing) { if (k === 'Escape') { eat(); if (!e.repeat) this.skip(); } else if (['F2', 'KeyM', 'KeyC', 'KeyT', 'KeyR'].includes(k)) eat(); return; }
    eat(); if (k === 'ArrowDown' || k === 'KeyS') this.pick(this.row + 1, this.col); else if (k === 'ArrowUp' || k === 'KeyW') this.pick(this.row - 1, this.col); else if (k === 'ArrowLeft' || k === 'KeyA') this.pick(this.row, this.col - 1); else if (k === 'ArrowRight' || k === 'KeyD') this.pick(this.row, this.col + 1);
    else if (!e.repeat && ['Enter', 'KeyF', 'Space'].includes(k)) this.btn[this.row][this.col].click();
  }
  /** Dịch sẵn vật liệu và vẽ thử vài khung hình dưới danh sách, để lúc mở màn không bị đen hay khựng. */
  async ready() {
    const { g, scene, camera } = this.ch, r = g.renderer, was = r.getRenderTarget(); r.setRenderTarget(g.composer.readBuffer);
    let done; try { done = r.compileAsync(scene, camera); } finally { r.setRenderTarget(was); }
    await Promise.race([done.catch(() => {}), new Promise((f) => setTimeout(f, 20000))]); this.warm = true; for (let k = 0; k < 3; k++) await this.c.frame();
  }
  /** Tua thật nhanh tới hết cảnh. */
  skip() { const s = this.c.show; if (!s || s.fast) return; s.fast = true; for (const a of this.c.anims) a.t = a.dur; this.tick = setInterval(() => { this.ui.advance(); for (let k = 0; k < 6 && s.fast && this.c.show === s; k++) this.ch.g.step(0.05, false); }, 60); }
  async play(r, i) {
    if (!this.listing || this.busy) return; this.busy = true; this.pick(r, i);
    const q = ALL[r], { ch } = this, h = ch.host, c = this.c = q.ch === 4 ? ch.ch4 : ch.ch3, [, ans, prep] = q.sub?.[i] ?? ['', 0], fade = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished;
    this.el.querySelector('p').textContent = 'Đang dựng cảnh...';
    try {
      S.reset(); S.set_quest('MQ_01_ROTTING_PRAYER', 'COMPLETED'); S.set_quest('MQ_02_BLIND_LIGHTHOUSE', 'COMPLETED'); S.set_stage('MQ_02_BLIND_LIGHTHOUSE', 4); S.set_flag('zone_3', true); if (q.ch === 4 || q.at > AT.đèn) S.set_flag('zone_4', true); S.s('ch3/mới', 1); S.s('ch3/intro', 1);
      choose('scout', 'STAYED'); if (q.ch === 4) { S.set_flag('zone_4', true); to(AT.xong); ready4(q.at); } else to(q.at); q.set?.(c); prep?.(c); h._p_hp = h._p_max_hp; h._sword_drawn = false; h._is_night = false; h._set_clock((q.night ? 22 : q.ch === 3 && q.at === AT.họp ? 20.6 : 10) * 60);
      c.show = null; h._cinematic_lock = true; await q.go?.(c); c.key = null; c.settle(); for (let k = 0; k < 20; k++) await c.frame();
      if (q.night) h._is_night = true; h._cinematic_lock = true; await fade(0, 0.01); await this.ready(); c.show = { ans }; this.el.remove(); document.body.append(this.hint); ch.hud.el.classList.remove('gal'); await q.run(c);
    } catch (e) { console.error(e); this.err = e; } finally {
      clearInterval(this.tick); h._cinematic_lock = true; if (!h._fade_rect.color.a) await fade(1, 0.4); if (c.battle?.on) c.battle.stop(); c.show = null; c.live = false; await fade(0, 0.01);
      this.el.querySelector('p').textContent = this.err ? `Cảnh này bị lỗi: ${this.err.message}` : 'Chọn một cảnh rồi ấn Enter hoặc bấm chuột. Đang xem thì ấn Esc để dừng.'; this.err = null; this.busy = this.warm = false; this.open();
    }
  }
  quit() { const u = new URL(location.href); u.search = ''; location.href = u.href; }
  dispose() { removeEventListener('keydown', this.on, true); clearInterval(this.tick); this.el.remove(); this.hint.remove(); this.css.remove(); }
}
