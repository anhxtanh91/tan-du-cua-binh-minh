// Các thành phố đứng trong bản đồ lớn của Chương 1 (Dawnlight, Sylvalen, Aurelia, Bến Thuyền Gió, Aethelport). Mọi thứ của một nơi (nhà, đất, dân, đèn, va chạm) tính theo toạ độ riêng, gốc ở tâm;
// cả nơi đó là một THREE.Group nên dời đi đâu cũng được. Khung hình của Chương 1 soi gương trái phải (engine/mirror.js) nên nhóm này cũng lật x (SIDE = -1): hai lần lật thành ra đúng như trang riêng. Bộ dựng là src/city, chung với các trang riêng dawnlight.html, sylvalen.html.
// src/city đọc số liệu của nơi đang mở (city/site.js), nên hàm nào của TownSite đụng tới nó cũng phải gọi open(this.site) trước.
import { relief } from './relief.js';
import { fed } from '../ch4/quest.js';
import * as THREE from 'three';
import { Batch, night } from '../city/batch.js';
import { TexArray } from '../city/cityTex.js';
import { Bubbles } from '../city/cityHud.js';
import { CELL, G } from '../city/kit.js';
import { Crowd, dir8 } from '../city/crowd.js';
import { townFx } from '../city/fx.js';
import { buildGround } from '../city/ground.js';
import { CityWorld } from '../city/nav.js';
import { NX, WORLD, height, open, site } from '../city/site.js';
import { TREES } from '../city/trees.js';
import { SaveManager } from '../ch1/saveManager.js';
import { AURELIA } from '../aurelia/aurelia.js';
import { AETHELPORT } from '../city/aethelport.js';
import { BENGIO } from '../bengio/bengio.js';
import { DAWNLIGHT } from '../dawnlight/dawnlight.js';
import { SYLVALEN } from '../sylvalen/sylvalen.js';
import { mirror } from '../engine/mirror.js';
import { MOBILE } from '../engine/touch.js';
import { Aprons } from './apron.js';
import { CELL as GRID } from './terrain.js';
import { planOf } from './plans.js';
import { PLANS } from './towns.js';
import { Loose } from './townEdit.js';

const SIDE = -1;
const SEE = 70, NEAR = 78;                   // nhìn xa về phía bắc; cách hàng rào hơn NEAR mét thì trấn không vẽ, dân đứng yên
const AHEAD = 240;                          // điện thoại ít bộ nhớ: Kael còn cách một nơi chừng này mét thì mới dựng nơi ấy
const LETTER = 'item_caelor_letter', PASS = 'item_dawnlight_pass';
const LAMP = new THREE.Color('#ffc070');
/** mine: phần mặt bằng mang vào bản đồ lớn, rừng xa hơn đã có bản đồ lo. strict: hỏi giấy ở cổng; rim: nền đất ra ngoài hàng rào mấy mét. */
const KINDS = {
  // trong rào, sát rào và đống gỗ thay cọc cạnh cổng bắc
  dawnlight: { site: DAWNLIGHT, strict: true, rim: 2.2, mine: (x, z, e) => e < 1.5 || (e < 11 && Math.abs(x) > 4 && Math.abs(x) < 22 && z < 0) },
  // cả ba lớp cổ thụ ôm quanh, nền rừng đi theo tới hết vòng cây
  sylvalen: { site: SYLVALEN, strict: false, rim: 17, apron: true, mine: (x, z, e) => e < 5 || (e < 19 && Math.min(Math.abs(x), Math.abs(z)) > 5) },
  // vườn cây, cối xay quanh tường đi theo cả khối
  aurelia: { site: AURELIA, strict: false, rim: 44, mine: (x, z, e) => e < 42 },
  // sàn tre ngoài biển và bãi cát; đất và biển bên dưới là của bản đồ
  bengio: { site: BENGIO, strict: false, rim: 6, mine: (x, z, e) => e < 8 },
  // hào nước, cầu qua hào và tàu đậu trước bến
  aethelport: { site: AETHELPORT, strict: false, rim: 24, mine: (x, z, e) => e < 23 },
};

export class TownSite {
  /** Nạp ảnh, lập mặt bằng và dựng hình; chưa gắn vào cảnh. pace: nghỉ tay giữa chừng cho game chạy tiếp (Towns). */
  async load(pace) {
    const t = this, { id, A, B } = t, mine = (x, z) => t.mine(x, z), // hình người và gạch lát là của chung mọi thành phố, cảnh sau còn dùng: đã làm (calm) thì làm cho hết
      calm = async (now) => { if (!now) await pace(); open(t.site); }, rest = async (now) => { await calm(now); if (t.town.gone) throw new Error('cảnh đã đóng'); };
    open(t.site);
    t.group.clear();
    t.tex = new TexArray({ flipSigns: SIDE * mirror.k < 0 }); t.crowd = new Crowd();
    const [, , , P] = await Promise.all([t.tex.load([...TREES, ...(t.site.images ?? [])]), t.crowd.load(calm), t.site.load(), t.plot()]);
    await rest();
    t.plan = P;
    const b = t.batch = Object.assign(new Batch(t.group, t.tex), { whole: t.site.whole }), bake = async (ids) => { for (const k of new Set(ids)) { b.model(k); await rest(); } };
    site.models(b, P);
    await bake(P.marks.map((h) => h.id));
    site.more(P, (h) => b.model(h.id).door * h.it.s);
    if (PLANS[id].bay) t.beach(P);
    P.items = P.items.filter((i) => mine(i.x, i.z)); P.solids = P.solids.filter((i) => mine(i.x, i.z)); P.lamps = P.lamps.filter((l) => mine(l[0], l[1]));
    await rest();
    for (const it of P.items) b.add(it.id, it.x, it.z, it);
    await bake(P.items.map((i) => i.id));
    b.build();
    await rest();
    t.world = new CityWorld(P);
    await rest();
    // ngoài cổng: lối đất do apron.js vẽ, ăn theo đường đã tô trên bản đồ
    if (KINDS[id].apron) P.ground.forEach((g, k) => { const x = WORLD.x0 + ((k % NX) + 0.5) * CELL, z = WORLD.z0 + (Math.floor(k / NX) + 0.5) * CELL; if ((g === G.đất || g === G.đáRêu) && t.edge(x, z) > 0.4) P.ground[k] = G.rừng; });
    const o = t.group.position, left = (x, s) => (SIDE > 0 ? o.x + x : o.x - x - s);      // mép trái trên bản đồ của ô rộng s
    if (!site.water) { t.ground = await buildGround(t.group, P, { rim: [A, B, KINDS[id].rim], rest: calm, bent: (x, z) => t.edge(x + 1, z + 1) < KINDS[id].rim + 3 && relief.bent(left(x, 2), o.z + z), even: (x, z, s) => [0, 1].every((a) => [0, 1].every((b) => t.edge(x + a * s, z + b * s) < -2)) && relief.even(left(x, s), o.z + z, s) }); await rest(true); t.ground.position.y = 0.02; }
    if (KINDS[id].apron) t.aprons = new Aprons(t, t.ground.userData.tiles);
  }
  /** Bãi biển thật trên bản đồ không khớp hẳn mặt bằng (người chơi đắp, lấp biển): đồ và người trên bãi đứng theo mặt cát thật, chỗ nào đã thành nước thì bỏ. */
  beach(P) {
    const { terrain: T, towns } = this.town.ch.map, at = towns.find((q) => q.id === this.id), { floor } = this.site;
    const low = (q) => (floor(q.x, q.z, 0.3) === null ? T.sample(at.x + SIDE * q.x, at.z + q.z)?.y ?? 0 : 0), lost = [];
    P.items = P.items.filter((q) => {
      if (q.bob !== undefined || q.y !== 0 || /^(sàn|ván|lan can|cọc)/.test(q.id)) return true;
      const y = low(q);
      if (y < -0.75) { lost.push(q); return false; }
      if (y < 0) q.y = y;
      return true;
    });
    const gone = (q, r) => lost.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < r);
    P.solids = P.solids.filter((q) => !gone(q, 1.2));
    P.lamps = P.lamps.filter((l) => !gone({ x: l[0], z: l[1] }, 1.2));
    for (const k in P.spots) { const l = P.spots[k].filter((q) => low(q) > -0.75 && !(k === 'sửa thuyền' && gone(q, 1.6))); if (l.length) P.spots[k] = l; }
  }
  /** Mặt bằng tính ở luồng nền; gọi sớm thì lúc cần đã có sẵn. */
  plot() { return this.plotted ??= planOf(this.id, () => { open(this.site); return this.site.makePlan(); }); }
  constructor(id) {
    const { site, strict, mine, rim } = KINDS[id], { A, B, edge, clear } = PLANS[id];
    Object.assign(this, { id, site, strict, A, B, edge, rim, mine: (x, z) => Math.abs(x) < A + Math.max(20, clear) && Math.abs(z) < B + Math.max(20, clear) && mine(x, z, edge(x, z)) });
    this.v = new THREE.Vector3(); this.me = { pos: new THREE.Vector3() }; this.cam = { position: new THREE.Vector3() }; this.look = new THREE.Vector3(); this.chat = 4; this.shown = false;
    this.ready = false;      // đã dựng xong và đứng vào cảnh; chưa thì chỉ mới biết chỗ đứng
    this.group = new THREE.Group(); this.group.name = 'thành phố';
  }

  doorOf(h) { const m = this.batch.model(h.id), k = h.it.s, u = m.door * k, v = Math.max(h.d / 2, h.ry ? 0 : m.box.max.z) + 0.55, c = Math.cos(h.ry), s = Math.sin(h.ry); return { x: h.x + u * c + v * s, z: h.z - u * s + v * c }; }
  /** ch: cảnh Chương 1; at: {id, x, z}. */
  start(ch, at) {
    open(this.site);
    this.ch = ch;
    this.loose = new Loose(this, SIDE);
    this.loose.apply(at.edits);
    this.crowd.build(this.group, this.plan, this.world, (h) => this.doorOf(h));
    if (this.id === 'sylvalen') this.crowd.people = this.crowd.people.filter((p) => p.talk !== 'seraphina' && p.talk !== 'vua');      // hai người này do Chương 3 giữ (ch3/court.js)
    this.guards = this.crowd.people.filter((p) => p.gate); this.mayPass = this.strict ? null : true;
    this.crowd.sunk = (x, z) => this.batch.sunk(x, z);
    this.hang();
    Object.assign(this, townFx(this.group, this.plan, this.batch));
    this.air = site.air?.(this.group);
    this.hud = new Bubbles(ch.g.ui);
    this.place(at.x, at.z);
    ch.world.zoneGroup('').add(this.group);
    this.show(false);
    this.ready = true;
  }
  /** Các cửa hiệu bấm F xem được. */
  hang() { this.doors = this.plan.marks.filter((h) => site.ABOUT[h.id] && !h.it.off).map((h) => ({ ...this.doorOf(h), id: h.id })); }
  /** Các ô lưới bản đồ [ix, iz] nằm trên hào nước, bến trong phố. */
  moat() {
    if (!this.site.moat) return [];
    open(this.site);
    const [x0, x1, half] = this.site.moat, { x: X, z: Z } = this.group.position, o = [];
    for (let iz = Math.ceil((Z - half) / GRID); iz * GRID < Z + half; iz++) for (let ix = Math.ceil((X - x1) / GRID); ix * GRID < X - x0; ix++) if (this.world.kind(X - (ix + 0.5) * GRID, (iz + 0.5) * GRID - Z) === G.nước) o.push([ix, iz]);
    return o;
  }
  place(x, z) { this.group.position.set(x, 0, z); this.group.scale.x = SIDE; this.group.updateMatrixWorld(true); this.seen = null; if (this.ch) this.aprons?.fit(this.ch.map.terrain); }
  local(p, out) { return out.set(SIDE * (p.x - this.group.position.x), p.y, p.z - this.group.position.z); }
  show(on) { if (on !== this.shown) { this.shown = on; this.stale = true; } this.group.visible = on; if (!on) this.hud.el.style.display = 'none'; }

  // ------------------------------------------------------------ va chạm (physics.js hỏi, toạ độ bản đồ)
  /** Mặt thềm phố, bậc đá tại (x, z); 0 là đất bằng, null nếu ở ngoài trấn. */
  floor(x, z) { x = SIDE * (x - this.group.position.x); z -= this.group.position.z; if (Math.abs(x) > this.A || Math.abs(z) > this.B || this.edge(x, z) >= 0) return null; open(this.site); return site.floor ? site.floor(x, z) : height(x, z); }
  blocked(x, z, y) {
    const u = SIDE * (x - this.group.position.x), w = z - this.group.position.z;
    if (!this.mayPass && !this.came && this.atGate(u, w)) return true;
    if (!this.mine(u, w) || y >= 6) return false;
    open(this.site);
    return (this.world.solid(u, w) || height(u, w) > y + 0.35);
  }
  /** Lối đi dưới một trong bốn cổng, tới chỗ hai người lính đứng chắn. */
  atGate(x, z) { return this.plan.gates.some((g) => { const out = (x - g.x) * g.nx + (z - g.z) * g.nz, off = Math.abs((x - g.x) * g.nz) + Math.abs((z - g.z) * g.nx); return off < 3 && out > -1 && out < 2.4; }); }
  /** Có giấy thông hành thì hai người lính mỗi cổng dạt sang bên, chưa có thì đứng chắn giữa lối. */
  guard() {
    const ok = !this.strict || SaveManager.has_item(PASS);
    if (ok === this.mayPass) return;
    this.mayPass = ok;
    for (const p of this.guards) { const { g, e, p: at } = p.gate, d = ok ? 2.05 : 0.75, out = ok ? 3 : 2.1; at.x = g.x + g.nx * out + Math.abs(g.nz) * e * d; at.z = g.z + g.nz * out + Math.abs(g.nx) * e * d; p.x = at.x; p.z = at.z; }
  }
  /** Tên khu phố tại chỗ Kael đứng, null nếu đã ra xa trấn. */
  region(p) { const x = SIDE * (p.x - this.group.position.x), z = p.z - this.group.position.z; return this.edge(x, z) < Math.max(10, this.rim) ? this.site.district(x, z) : null; }

  // ------------------------------------------------------------ mỗi khung hình
  /** Kael (hay tàu của cậu) đủ gần để phải thấy nơi này. */
  close(far, high) { return far < (high ? 150 : NEAR) + Math.max(0, this.rim - 17); }
  wanted(pos) { const p = this.local(pos, this.me.pos); return this.close(this.edge(p.x, p.z), !!this.town?.ch.harbour?.voyage); }
  /** busy: đang hội thoại, mở bảng, bị khoá điều khiển. */
  update(dt, pos, min, out, busy) {
    const me = this.local(pos, this.me.pos), far = this.edge(me.x, me.z), high = !!this.ch.harbour?.voyage, on = out && this.close(far, high);        // high: Kael đang lái tàu, máy quay ở trên cao
    if (on !== this.shown) this.show(on);
    // đang ở trong trấn mà không có giấy thì vẫn ra được; ra hẳn rồi mới bị chặn
    if (far < 0) this.came = true; else if (far > 5) this.came = false;
    this.near = null; this.guard();
    if (!on) return;
    if (high) { this.survey(pos, min); return; }
    open(this.site);
    if (this.stale || Math.abs(min - this.min) > 15) { this.crowd.settle(min); this.stale = false; }
    this.min = min;
    const c = this.ch.camera, cam = this.local(c.position, this.cam.position), look = this.look.set(cam.x, me.y + 0.85, cam.z - 13.8), half = Math.tan(THREE.MathUtils.degToRad(18)) * Math.max(1.2, c.aspect);
    if (!this.seen || Math.hypot(this.seen[0] - look.x, this.seen[1] - look.z) > 1.2) {
      this.seen = [look.x, look.z];
      this.batch.show(look.x, cam.z - 1.5, look.z - SEE, 7 * half * 1.9 + 6, (SEE + 14) * half + 8);
    }
    const back = Math.max(6, cam.z - me.z);
    this.batch.cutaway(dt, me, (cam.y - me.y) / back, (d) => (back - d) * half * 1.1, !this.was); this.was = true;
    this.crowd.update(dt, min, look, this.cam, this.me);
    this.smokeMat.uniforms.view.value.set(look.x, look.z);
    this.air?.(pos, this.dark ?? 0);
    this.talk(dt, me, busy);
  }
  talk(dt, p, busy) {
    this.hud.el.style.display = busy ? 'none' : '';
    if (!busy) {
      const who = this.crowd.nearest(p.x, p.z, p.y), door = this.doors.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < 1.5);
      if (who) this.near = { who, x: who.x, y: who.y + (/girl|boy/.test(who.sheet) ? 1.5 : 1.95), z: who.z, text: 'Nói chuyện' }; else if (door) this.near = { door, x: door.x, y: height(door.x, door.z) + 2, z: door.z, text: site.NAMES[door.id] };
      const stop = this.mayPass ? null : this.guards.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5 && this.edge(p.x, p.z) > 0);
      if (stop && !this.warned) this.hud.say(stop, 'Đứng lại! Giấy thông hành đâu?');
      this.warned = !!stop;
      if ((this.chat -= dt) <= 0) {
        this.chat = 2.2 + Math.random() * 3;
        const l = this.crowd.people.filter((q) => !q.hidden && q.talk && !(q.gate && this.mayPass) && Math.hypot(q.x - p.x, q.z - p.z) < 9 && !this.hud.says.some((s) => s.p === q) && q !== who), q = l[Math.floor(Math.random() * l.length)];
        if (q) { const b = site.TALK[q.talk].bark; this.hud.say(q, b[Math.floor(Math.random() * b.length)]); }
      }
    }
    this.hud.bubbles(dt, (x, y, z) => this.project(x, y, z));
  }
  project(x, y, z) {
    const g = this.group.position, q = this.v.set(SIDE * x + g.x, y, z + g.z).project(this.ch.camera), ui = this.ch.g.ui, k = ui.scale;
    return { x: ((q.x * mirror.k * 0.5 + 0.5) * innerWidth - (innerWidth - 480 * k) / 2) / k, y: ((0.5 - q.y * 0.5) * innerHeight - (innerHeight - 270 * k) / 2) / k };
  }
  /** Nhãn [F] trên đầu người hay cửa nhà gần nhất; gọi sau khi giao diện của Chương 1 đã vẽ nhãn của nó. */
  prompt() { const n = this.near; if (n && !this.hud.says.some((s) => s.p === n.who)) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  /** Kael bấm F. */
  act() {
    const n = this.near, hud = this.ch.hud, p = this.me.pos;
    if (!n) return false;
    open(this.site);
    if (n.door) { hud.show_dialog([[site.NAMES[n.door.id], site.ABOUT[n.door.id]]]); return true; }
    const q = n.who, T = site.TALK[q.talk];
    q.dir = dir8(p.x - q.x, p.z - q.z); q.moving = false;
    if (q.gate) { this.papers(q); return true; }
    if (!T.say) { this.hud.say(q, T.bark[Math.floor(Math.random() * T.bark.length)]); return true; }
    const who = q.sheet === 'hanna' && !/phụ nữ|Quý bà|Ca nữ/.test(T.who) ? 'Người phụ nữ' : q.sheet === 'elder_f' ? 'Bà cụ' : T.who ?? 'Người Elf';
    this.crowd.talking = q;
    hud.show_dialog([[who, T.say[Math.floor(Math.random() * T.say.length)]]], () => { this.crowd.talking = null; });
    return true;
  }
  /** Hỏi giấy ở cổng: thư của vua Elf đổi được giấy thông hành. */
  papers(q) {
    const who = site.TALK[q.talk].who, say = (l, then) => { this.crowd.talking = q; this.ch.hud.show_dialog(l.map((t) => [who, t]), () => { this.crowd.talking = null; then?.(); }); };
    if (this.mayPass) say(fed() ? ['Đứng lại. Tên gì? ...Lạ nhỉ, hình như hôm qua tôi hỏi rồi.', 'Giấy thì đúng. Vào đi.'] : ['Giấy còn hạn. Vào đi, nhớ đừng lang thang sau khi tối trời.']);
    else if (SaveManager.has_item(LETTER)) say(['Dấu lá bạc… đúng là chữ của Vua Caelor. Đã lâu lắm rồi mới có người mang thư từ Sylvalen tới.', 'Đợi chút, tôi viết giấy thông hành cho. Vào Toà Thị Chính ghi tên trước khi trời tối. Ở đây ai cũng phải có tên trong sổ.'], () => { SaveManager.take_item(LETTER); SaveManager.give_item(PASS); });
    else say(['Đứng lại. Muốn vào trấn phải có giấy thông hành.', 'Giấy chỉ cấp cho người được Vua Caelor của Sylvalen viết thư giới thiệu. Không có thư thì quay về đi.'], () => { if (!SaveManager.flag('dawnlight_refused')) { SaveManager.set_flag('dawnlight_refused', true); this.ch.hud.toast('Nhật ký: Giấy vào Trấn Dawnlight'); } });
  }
  /** Chế độ xây dựng: nhìn từ trên cao, không hạ nhà, dân đứng yên. */
  survey(mid, min) {
    open(this.site);
    this.show(true);
    this.hud.el.style.display = 'none';
    const m = this.local(mid, this.look), h = this.ch.camera.position.y, far = 60 + h * 2.2;
    if (!this.seen || this.seen[2] !== h || Math.hypot(this.seen[0] - m.x, this.seen[1] - m.z) > 3) { this.seen = [m.x, m.z, h]; this.batch.show(m.x, m.z + far, m.z - far, far, far); }
    this.batch.cutaway(0, { x: 0, y: 0, z: 1e5 }, 1, () => 0, true); this.was = false;
    if (this.stale) { this.crowd.settle(min); this.stale = false; }
    this.aprons?.fit(this.ch.map.terrain, 20);
    this.crowd.update(0, min, m, { position: this.local(this.ch.camera.position, this.cam.position) }, this.me);
  }
  /** Hiện phần nằm trong khung chữ nhật tâm (x, z), nửa cạnh w x h, để chụp bản đồ từng ô cho nhẹ. */
  showIn(x, z, w, h) {
    const m = this.local({ x, y: 0, z }, this.look), r = this.rim + 20, on = Math.abs(m.x) < this.A + r + w && Math.abs(m.z) < this.B + r + h;
    this.show(on); this.seen = null;
    if (on) this.batch.show(m.x, m.z + h + 25, m.z - h - 25, w + 10, w + 10);
  }

  /** Đèn đường và cửa sổ theo giờ; list: các đèn đang tranh 8 chỗ sáng thật của cảnh (chapter1.js). */
  light(list, pos, day, min, fog) {
    this.dark = 1 - day;
    if (!this.shown) return;
    const dark = 1 - day, h = min / 60, on = THREE.MathUtils.smoothstep(dark, 0.25, 0.8), g = this.group.position;
    night.uNight.value = on * (h > 21.5 ? Math.max(0.3, 0.8 - (h - 21.5) * 0.3) : h < 4 ? 0.22 : h < 7 ? 0.45 : 0.8);
    this.pools.material.opacity = on * 0.17; this.halo.material.opacity = on * 0.5; this.pools.visible = this.halo.visible = on > 0.01;
    this.smokeMat.uniforms.tone.value.copy(fog).lerp(this.white ??= new THREE.Color(1, 1, 1), 0.35 * day);
    if (on > 0.01) for (const [x, z, y, , col] of this.plan.lamps) {
      const d = (SIDE * x + g.x - pos.x) ** 2 + (z + g.z - pos.z) ** 2;
      if (d < 500) { const c = col ? new THREE.Color(col) : LAMP; list.push([d - 64, new THREE.Vector3(SIDE * x + g.x, y - 0.3, z + g.z + 0.35), c.clone().convertLinearToSRGB().toArray(), on * 3.4, 8, 1]); }
    }
  }
  dispose() { this.hud?.dispose(); this.crowd.dispose(); }
}

/**
 * Mọi thành phố của bản đồ lớn, cho phần còn lại của game hỏi như một nơi duy nhất.
 * Dựng cả năm nơi mất nhiều giây, nên vào game trước rồi mới dựng dần từng nơi, gần Kael trước, mỗi khung hình một ít. Kael tới nơi chưa dựng xong thì game dừng chờ (hold).
 */
export class Towns {
  constructor() {
    this.all = Object.keys(KINDS).map((id) => new TownSite(id));
    for (const t of this.all) t.town = this;
    this.rush = false; this.since = 0;
  }
  /** Những nơi đã dựng xong. */
  get list() { return this.all.filter((t) => t.ready); }
  get ready() { return this.all.every((t) => t.ready); }
  get(id) { return this.all.find((t) => t.id === id); }
  /** Nơi còn xa, bản di động chưa dựng vội. */
  asleep(t) { const p = this.ch.host._player.position, g = t.group.position; return MOBILE && !t.ready && !this.rush && Math.hypot(Math.max(0, Math.abs(g.x - p.x) - t.A), Math.max(0, Math.abs(g.z - p.z) - t.B)) > AHEAD; }
  /** Lập mặt bằng trước ở luồng nền. */
  plot() { for (const t of this.all) t.plot(); }
  start(ch, towns) {
    this.ch = ch; this.terrain = ch.map.terrain;
    this.settle(towns);
    this.dig();
    this.work = this.build().catch((e) => { console.error('dựng thành phố', e); throw e; });
    this.work.catch(() => {});
  }
  /** Nghỉ tay khi đã làm liền hơn 6 ms (máy yếu, khung hình lâu thì tới 15 ms), để game vẽ tiếp khung hình. Đang vội thì làm một mạch. */
  pace = async () => {
    if (this.rush || performance.now() - this.since < Math.max(6, this.ch.g.real * 300)) return;
    await new Promise((r) => { this.wake = r; setTimeout(r, 10); });
    this.since = performance.now();
  };
  /** city/site.js chỉ mở được một nơi mỗi lúc, nên dựng lần lượt chứ không cùng lúc. */
  async build() {
    for (;;) {
      const p = this.ch.host._player.position, far = (t) => Math.hypot(t.group.position.x - p.x, t.group.position.z - p.z), t = this.all.filter((q) => !q.ready).sort((a, b) => far(a) - far(b))[0];
      if (!t) return;
      if (this.asleep(t)) { await new Promise((r) => { this.wake = r; setTimeout(r, 1000); }); if (this.gone) return; continue; }
      for (let n = 0; ; n++) {
        try { await t.load(this.pace); break; } catch (e) { if (this.gone) return; if (n > 4) throw e; console.warn('tải lại', t.id, e); await new Promise((r) => setTimeout(r, 1500 * (n + 1))); }      // rớt mạng giữa chừng
      }
      if (this.gone) return;
      const { map } = this.ch;
      t.start(this.ch, map.towns.find((q) => q.id === t.id));
      this.dig();
      // cây cỏ quanh đó mọc lúc chưa biết nhà cửa đứng đâu: trồng lại
      const { x, z } = t.group.position, r = 60;
      map.flora.shade(); map.flora.redo({ min: { x: x - t.A - r, y: z - t.B - r }, max: { x: x + t.A + r, y: z + t.B + r } });
      await this.pace();
    }
  }
  /** Dựng nốt cho xong ngay (F2 cần đủ mọi nơi). */
  async finish() { this.rush = true; this.wake?.(); try { await this.work; } finally { this.rush = false; } }
  /** Kael đang ở sát một nơi chưa dựng xong: che màn hình, dừng game, dựng cho xong nơi đó. */
  async hold(t) {
    if (this.holding) return;
    this.holding = this.rush = true; this.wake?.();
    const { g } = this.ch, cover = await g.freeze();
    while (!t.ready && !this.gone) await new Promise((r) => setTimeout(r, 60));
    this.holding = this.rush = false;
    cover.done();
  }
  /** Khoét mặt đất của bản đồ ở chỗ có hào nước. Kéo thành phố bằng chuột thì chờ thả ra mới gọi. */
  dig() { this.terrain.punch(this.list.flatMap((t) => t.moat())); }
  /** Bản đồ vừa nạp lại: đứng vào chỗ mới. */
  settle(towns) { for (const t of towns) this.get(t.id)?.place(t.x, t.z); }
  /** Bản đồ vừa nạp lại: từng món trong phố cũng về đúng chỗ bản đồ ghi. */
  sync(towns) { for (const t of towns) { const s = this.get(t.id); if (s?.ready) s.loose.apply(t.edits); } }
  floor(x, z) { for (const t of this.all) { const y = t.floor(x, z); if (y !== null) return y; } return null; }
  blocked(x, z, y) { return this.list.some((t) => t.blocked(x, z, y)); }
  region(p) { for (const t of this.all) { const r = t.region(p); if (r) return r; } return null; }
  update(dt, pos, min, out, busy) {
    for (const t of this.list) t.update(dt, pos, min, out, busy);
    const near = out && !this.ready && this.all.find((t) => !t.ready && t.wanted(pos));
    if (near) this.hold(near);
  }
  get near() { return this.list.find((t) => t.near) ?? null; }
  prompt() { this.near?.prompt(); }
  act() { return this.near?.act() ?? false; }
  survey(mid, min) { for (const t of this.list) t.survey(mid, min); }
  /** Khung w x h mét (nửa cạnh) quanh (x, z) có dính nơi nào chưa dựng xong không. */
  missing(x, z, w, h) { return this.all.some((t) => !t.ready && !this.asleep(t) && Math.abs(x - t.group.position.x) < t.A + 80 + w && Math.abs(z - t.group.position.z) < t.B + 80 + h); }
  showIn(...a) { for (const t of this.list) t.showIn(...a); }
  light(...a) { for (const t of this.list) t.light(...a); }
  dispose() { this.gone = true; for (const t of this.list) t.dispose(); }
}
