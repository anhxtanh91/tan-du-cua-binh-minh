// Trên đỉnh các mỏm cao (bluffs.js): việc để làm khi đã leo lên (chỉ một lần có thưởng), khói lửa báo cho người ở dưới biết trên ấy có gì, và máy quay hạ xuống cho thấy cả vùng bên dưới.
import * as THREE from 'three';
import { GS } from '../ch1/gameState.js';
import { SaveManager } from '../ch1/saveManager.js';
import { Actor, dist } from './actor.js';
import { BLUFFS } from './bluffs.js';
import { relief } from './relief.js';
import { shiftOf, spots } from './spots.js';

const heal = (h) => { h._p_hp = h._p_max_hp; h._p_st = h._p_max_st; };
/** Việc trên đỉnh: ask: dòng nhắc; told: kể gì lần đầu; again: các lần sau; gold, potion: thưởng lần đầu; far: nhìn thấy (mở khoá) các biển gỗ dịch chuyển trong chừng này mét. */
const GIFTS = {
  mộ: { ask: 'Đặt hoa lên mộ', told: ['Bia khắc: "Mười một người đã đứng ở đây đêm Rạng Đông tắt, để làng dưới kia kịp chạy."', 'Bạn hái mấy bông hoa dại đặt xuống. Dưới chân bia có gói vải ai đó để lại cho người tới sau.'], again: 'Hoa lần trước vẫn còn tươi.', potion: 2, gold: 30, rest: true },
  tháp: { ask: 'Nhìn ra bốn phía', told: ['Từ đây thấy được từng ngã đường, từng cột khói bếp. Bạn ghi lại các biển chỉ đường trong tầm mắt.'], again: 'Gió trên này thổi quanh năm. Các ngã đường vẫn nằm yên dưới kia.', far: 700, gold: 20 },
  nghỉ: { ask: 'Ngồi sưởi lửa', told: ['Lửa ấm, cỏ thơm, mây trôi ngang dưới chân. Alden dúi cho bạn một bình sữa cừu pha thuốc.'], again: 'Bạn ngồi xuống bên lửa cho lại sức.', potion: 1, rest: true },
  miếu: { ask: 'Thắp hương ở miếu', told: ['Khói hương không bay lên mà cuộn quanh người bạn, rồi tan ra phía bắc.', 'Người Sylvalen bảo: ai chịu leo lên đây chào gió thì gió nhớ mặt.'], again: 'Gió khẽ xoay một vòng quanh bạn.', potion: 2, rest: true },
  sao: { ask: 'Đặt tay lên phiến đá', told: ['Đá ấm như có máu chảy bên trong. Trong một thoáng bạn nghe tiếng rì rầm của rất nhiều vì sao.', 'Khi mở mắt ra, trong lòng bàn tay có một mẩu tinh thể vỡ. Bán được khối tiền.'], again: 'Đá im lặng. Có lẽ phải đợi đêm khác.', gold: 90 },
  rương: { ask: 'Mở rương của trạm gác', told: ['Sổ trực cuối cùng ghi: "Bọn ta rút xuống núi. Ai lên được tới đây thì cứ lấy mà dùng."'], again: 'Rương trống không, chỉ còn cuốn sổ trực.', gold: 120, potion: 1, far: 500 },
  thuyền: { ask: 'Đọc bia mộ', told: ['"Ta muốn nằm ở nơi nhìn thấy mọi con tàu về bến." Không có tên.', 'Cái rương bên cạnh không khoá. Bên trong có một túi tiền và mảnh giấy: "Uống giùm ta một ly."'], again: 'Bạn đứng nhìn ra biển một lúc cùng người thuyền trưởng.', gold: 100 },
  pháo: { ask: 'Nhóm lại pháo hiệu', told: ['Ngọn lửa bùng cao. Phía xa, từng đồi một đáp lại bằng ánh lửa của mình.', 'Vậy là ở miền đông vẫn còn người thức.'], again: 'Pháo hiệu vẫn cháy.', gold: 80, far: 900 },
};
const SMOKE = { trai_cuu: 2.2, phao_hieu: 3.4, thap_canh: 1.6, nghia_dia: 1.2 }, PUFFS = 9;
const puff = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); };

export class Summits {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.k = 0;
    this.list = relief.views.map((v) => ({ ...v, q: BLUFFS.find((b) => b.id === v.id) })).filter((v) => v.q);
    this.root = new THREE.Group(); ch.scene.add(this.root);
    const map = puff();
    for (const s of this.list) {
      const f = s.q.folk;
      if (f) { s.a = new Actor(this.h, { sheet: f.sheet, name: f.name, x: s.x + f.at[0], z: s.z + f.at[1] }); s.a.base = { x: s.a.x, z: s.a.z }; }
      if (SMOKE[s.id]) s.smoke = Array.from({ length: PUFFS }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: 0xcfd2d6 })); this.root.add(m); return m; });
    }
    this.t = 0;
  }
  places() { return this.list.filter((s) => s.a).map((s) => ({ id: `đỉnh/${s.id}`, name: s.a.name, sheet: s.a.sheet, x: s.a.base.x, z: s.a.base.z, note: `ở ${s.q.name}` })); }
  /** Đang đứng trên đỉnh mỏm nào. */
  top(p) { return this.list.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r - 0.5) ?? null; }
  /** Đứng trên đỉnh: máy quay lùi ra, hạ xuống và ngẩng lên để thấy đường chân trời, gần giữa đỉnh thì rõ nhất. */
  gaze(dt, p, out) {
    const s = out && !this.h._cinematic_lock && !this.ch.harbour.voyage && !this.ch.horses.race && this.top(p), to = s ? THREE.MathUtils.smoothstep(s.r - Math.hypot(p.x - s.x, p.z - s.z), 0.5, 5) : 0;
    this.k += (to - this.k) * Math.min(1, dt * 1.7);
    if (this.k < 0.002) return;
    const c = this.ch.camera, k = this.k * this.k * (3 - 2 * this.k);
    c.position.y -= 2.3 * k; c.position.z += 2.4 * k; c.rotation.x += 0.2 * k; c.updateMatrixWorld();
  }
  update(dt, pos, out, busy) {
    this.near = null; this.root.visible = out; this.t += dt;
    if (this.moved !== spots.version) { this.moved = spots.version; for (const s of this.list) if (s.a) { const [dx, dz] = shiftOf(`đỉnh/${s.id}`); s.a.x = s.a.base.x + dx; s.a.z = s.a.base.z + dz; } }
    for (const s of this.list) {
      const d = dist(s, pos);
      if (s.a) { s.a.draw(dt, out && d < 60); if (d < 12) s.a.look(pos); }
      if (s.smoke) {
        const on = out && d < 240, [ox, oz] = s.id === 'phao_hieu' ? [0, -1] : s.id === 'trai_cuu' ? [0.4, 1.4] : [-3.2, -1], big = SMOKE[s.id];
        s.smoke.forEach((m, i) => { m.visible = on; if (!on) return; const q = (this.t * 0.07 + i / PUFFS) % 1; m.position.set(s.x + ox + q * q * 3 + Math.sin(i * 7) * 0.3 * q, 1.2 + q * 6 * big, s.z + oz); m.scale.setScalar((0.7 + q * 1.5) * big); m.material.opacity = 0.34 * Math.min(1, q * 6) * (1 - q); });
      }
    }
    if (!out) return;
    const s = this.top(pos);
    if (s && s !== this.on && dt) this.ch.g.ui.showRegion(s.q.name);
    if (dt) this.on = s;
    if (busy || !s) return;
    let best = 2.1;
    const offer = (x, z, y, text, act) => { const e = Math.hypot(x - pos.x, z - pos.z); if (e < best) { best = e; this.near = { x, y, z, text, act }; } };
    if (s.q.gift) offer(s.x + s.q.at[0], s.z + s.q.at[1], 1.6, GIFTS[s.q.gift].ask, () => this.gift(s));
    if (s.a) offer(s.a.x, s.a.z, s.a.y + 2.05, 'Nói chuyện', () => { const l = s.q.folk.say; s.n = (s.n ?? -1) + 1; this.h._say([[s.a.name, l[s.n % l.length]]]); });
  }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.ch.realm.project(n.x, n.y, n.z), n.text); }
  act() { this.near?.act(); }
  gift(s) {
    const g = GIFTS[s.q.gift], { h } = this, flag = `dinh_${s.id}`, first = !SaveManager.flag(flag);
    if (g.rest) heal(h);
    if (!first) { h._say([['', g.again]]); h._sync_hud(); return; }
    SaveManager.set_flag(flag, true);
    h._say(g.told.map((t) => ['', t]));
    const got = [];
    if (g.gold) { SaveManager.add_gold(g.gold); got.push(`${g.gold} vàng`); }
    if (g.potion) { GS.items.potion = Number(GS.items.potion) + g.potion; got.push(`${g.potion} bình máu`); }
    if (g.far) { const l = this.ch.realm.signs().filter((w) => dist(w.o, s) < g.far && !this.ch.realm.open(w) && !this.ch.gates.shut(w.o.x, w.o.z)); for (const w of l) SaveManager.set_flag(`way_${w.id}`, true); if (l.length) got.push(`thấy thêm ${l.length} biển dịch chuyển`); }
    h._play_sfx('clang', -12, 1.5); h._sync_hud();
    if (got.length) h._toast(`${s.q.name}: ${got.join(', ')}`);
  }
  dispose() { for (const s of this.list) for (const m of s.smoke ?? []) m.material.dispose(); }
}
