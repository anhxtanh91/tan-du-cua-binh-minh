// Trấn Dawnlight đứng trong bản đồ lớn của Chương 1. Mọi thứ của trấn (nhà, đất, dân, đèn, va chạm) tính theo toạ độ riêng, gốc ở tâm trấn;
// cả trấn là một THREE.Group nên dời đi đâu cũng được. Bộ dựng là src/city, chung với trang riêng dawnlight.html.
import * as THREE from 'three';
import { Batch, night } from '../city/batch.js';
import { TexArray } from '../city/cityTex.js';
import { Bubbles } from '../city/cityHud.js';
import { Crowd, dir8 } from '../city/crowd.js';
import { townFx } from '../city/fx.js';
import { buildGround } from '../city/ground.js';
import { CityWorld } from '../city/nav.js';
import { height, open, site } from '../city/site.js';
import { TREES } from '../city/trees.js';
import { SaveManager } from '../ch1/saveManager.js';
import { DAWNLIGHT } from '../dawnlight/dawnlight.js';
import { A, B, edge } from '../dawnlight/plan.js';
import { NAMES } from './towns.js';

const SEE = 70, NEAR = 78;                   // nhìn xa về phía bắc; cách hàng rào hơn NEAR mét thì trấn không vẽ, dân đứng yên
const LETTER = 'item_caelor_letter', PASS = 'item_dawnlight_pass';
const LAMP = new THREE.Color('#ffc070');
/** Phần mặt bằng mang vào bản đồ lớn: trong rào, sát rào và đống gỗ thay cọc cạnh cổng bắc. Rừng, ruộng quanh trấn đã có bản đồ lo. */
const mine = (x, z) => edge(x, z) < 1.5 || (edge(x, z) < 11 && Math.abs(x) > 4 && Math.abs(x) < 22 && z < 0);

export class TownSite {
  /** Nạp ảnh, lập mặt bằng và dựng hình; chưa gắn vào cảnh. */
  static async load() {
    const t = new TownSite();
    open(DAWNLIGHT);
    t.group = new THREE.Group(); t.group.name = 'thành phố';
    t.tex = new TexArray(); t.crowd = new Crowd();
    await Promise.all([t.tex.load(TREES), t.crowd.load(), site.load()]);
    const P = t.plan = site.makePlan(), b = t.batch = new Batch(t.group, t.tex);
    site.models(b, P);
    site.more(P, (h) => b.model(h.id).door * h.it.s);
    P.items = P.items.filter((i) => mine(i.x, i.z)); P.solids = P.solids.filter((i) => mine(i.x, i.z)); P.lamps = P.lamps.filter((l) => mine(l[0], l[1]));
    P.spots.ruộng = [];
    for (const it of P.items) b.add(it.id, it.x, it.z, it);
    b.build();
    t.world = new CityWorld(P);
    t.ground = await buildGround(t.group, P, { at: t.group.position, rim: [A, B, 2.2] });
    t.ground.position.y = 0.02;
    return t;
  }
  constructor() { this.v = new THREE.Vector3(); this.me = { pos: new THREE.Vector3() }; this.cam = { position: new THREE.Vector3() }; this.look = new THREE.Vector3(); this.chat = 4; this.shown = false; }

  doorOf(h) { const m = this.batch.model(h.id), k = h.it.s, u = m.door * k, v = Math.max(h.d / 2, h.ry ? 0 : m.box.max.z) + 0.55, c = Math.cos(h.ry), s = Math.sin(h.ry); return { x: h.x + u * c + v * s, z: h.z - u * s + v * c }; }
  /** ch: cảnh Chương 1; at: {id, x, z}. */
  start(ch, at) {
    this.ch = ch; this.at = at;
    this.crowd.build(this.group, this.plan, this.world, (h) => this.doorOf(h));
    this.guards = this.crowd.people.filter((p) => p.gate); this.mayPass = null;
    this.crowd.sunk = (x, z) => this.batch.sunk(x, z);
    this.doors = this.plan.marks.filter((h) => site.ABOUT[h.id]).map((h) => ({ ...this.doorOf(h), id: h.id }));
    Object.assign(this, townFx(this.group, this.plan, this.batch));
    this.hud = new Bubbles(ch.g.ui);
    this.place(at.x, at.z);
    ch.world.zoneGroup('').add(this.group);
    this.show(false);
  }
  place(x, z) { this.group.position.set(x, 0, z); this.group.updateMatrixWorld(true); this.seen = null; }
  local(p, out) { return out.set(p.x - this.group.position.x, p.y, p.z - this.group.position.z); }
  show(on) { if (on !== this.shown) { this.shown = on; this.stale = true; } this.group.visible = on; if (!on) this.hud.el.style.display = 'none'; }

  // ------------------------------------------------------------ va chạm (physics.js hỏi, toạ độ bản đồ)
  /** Mặt thềm phố, bậc đá tại (x, z); 0 là đất bằng, null nếu ở ngoài trấn. */
  floor(x, z) { x -= this.group.position.x; z -= this.group.position.z; return edge(x, z) < 0 ? height(x, z) : null; }
  blocked(x, z, y) {
    const u = x - this.group.position.x, w = z - this.group.position.z;
    if (!this.mayPass && !this.came && this.atGate(u, w)) return true;
    return mine(u, w) && y < 6 && (this.world.solid(u, w) || height(u, w) > y + 0.35);
  }
  /** Lối đi dưới một trong bốn cổng, tới chỗ hai người lính đứng chắn. */
  atGate(x, z) { return this.plan.gates.some((g) => { const out = (x - g.x) * g.nx + (z - g.z) * g.nz, off = Math.abs((x - g.x) * g.nz) + Math.abs((z - g.z) * g.nx); return off < 3 && out > -1 && out < 2.4; }); }
  /** Có giấy thông hành thì hai người lính mỗi cổng dạt sang bên, chưa có thì đứng chắn giữa lối. */
  guard() {
    const ok = SaveManager.has_item(PASS);
    if (ok === this.mayPass) return;
    this.mayPass = ok;
    for (const p of this.guards) { const { g, e, p: at } = p.gate, d = ok ? 2.05 : 0.75, out = ok ? 3 : 2.1; at.x = g.x + g.nx * out + Math.abs(g.nz) * e * d; at.z = g.z + g.nz * out + Math.abs(g.nx) * e * d; p.x = at.x; p.z = at.z; }
  }
  /** Tên khu phố tại chỗ Kael đứng, null nếu đã ra xa trấn. */
  region(p) { const x = p.x - this.group.position.x, z = p.z - this.group.position.z; return edge(x, z) < 10 ? site.district(x, z) : null; }
  name() { return NAMES[this.at.id]; }

  // ------------------------------------------------------------ mỗi khung hình
  /** busy: đang hội thoại, mở bảng, bị khoá điều khiển. */
  update(dt, pos, min, out, busy) {
    const me = this.local(pos, this.me.pos), on = out && edge(me.x, me.z) < NEAR;
    if (on !== this.shown) this.show(on);
    // đang ở trong trấn mà không có giấy thì vẫn ra được; ra hẳn rồi mới bị chặn
    const far = edge(me.x, me.z); if (far < 0) this.came = true; else if (far > 5) this.came = false;
    this.near = null; this.guard();
    if (!on) return;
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
    this.talk(dt, me, busy);
  }
  talk(dt, p, busy) {
    this.hud.el.style.display = busy ? 'none' : '';
    if (!busy) {
      const who = this.crowd.nearest(p.x, p.z, p.y), door = this.doors.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < 1.5);
      if (who) this.near = { who, x: who.x, y: who.y + (/girl|boy/.test(who.sheet) ? 1.5 : 1.95), z: who.z, text: 'Nói chuyện' }; else if (door) this.near = { door, x: door.x, y: height(door.x, door.z) + 2, z: door.z, text: site.NAMES[door.id] };
      const stop = this.mayPass ? null : this.guards.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5 && edge(p.x, p.z) > 0);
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
    const g = this.group.position, q = this.v.set(x + g.x, y, z + g.z).project(this.ch.camera), ui = this.ch.g.ui, k = ui.scale;
    return { x: ((q.x * 0.5 + 0.5) * innerWidth - (innerWidth - 480 * k) / 2) / k, y: ((0.5 - q.y * 0.5) * innerHeight - (innerHeight - 270 * k) / 2) / k };
  }
  /** Nhãn [F] trên đầu người hay cửa nhà gần nhất; gọi sau khi giao diện của Chương 1 đã vẽ nhãn của nó. */
  prompt() { const n = this.near; if (n && !this.hud.says.some((s) => s.p === n.who)) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  /** Kael bấm F. */
  act() {
    const n = this.near, hud = this.ch.hud, p = this.me.pos;
    if (!n) return false;
    if (n.door) { hud.show_dialog([[site.NAMES[n.door.id], site.ABOUT[n.door.id]]]); return true; }
    const q = n.who, T = site.TALK[q.talk];
    q.dir = dir8(p.x - q.x, p.z - q.z); q.moving = false;
    if (q.gate) { this.papers(q); return true; }
    if (!T.say) { this.hud.say(q, T.bark[Math.floor(Math.random() * T.bark.length)]); return true; }
    const who = q.sheet === 'hanna' && !/phụ nữ|Quý bà|Ca nữ/.test(T.who) ? 'Người phụ nữ' : q.sheet === 'elder_f' ? 'Bà cụ' : T.who;
    this.crowd.talking = q;
    hud.show_dialog([[who, T.say[Math.floor(Math.random() * T.say.length)]]], () => { this.crowd.talking = null; });
    return true;
  }
  /** Hỏi giấy ở cổng: thư của vua Elf đổi được giấy thông hành. */
  papers(q) {
    const who = site.TALK[q.talk].who, say = (l, then) => { this.crowd.talking = q; this.ch.hud.show_dialog(l.map((t) => [who, t]), () => { this.crowd.talking = null; then?.(); }); };
    if (this.mayPass) say(['Giấy còn hạn. Vào đi, nhớ đừng lang thang sau khi tối trời.']);
    else if (SaveManager.has_item(LETTER)) say(['Dấu lá bạc… đúng là chữ của Vua Caelor. Đã lâu lắm rồi mới có người mang thư từ Sylvalen tới.', 'Đợi chút, tôi viết giấy thông hành cho. Giữ kỹ, cổng nào cũng hỏi.'], () => { SaveManager.take_item(LETTER); SaveManager.give_item(PASS); });
    else say(['Đứng lại. Muốn vào trấn phải có giấy thông hành.', 'Giấy chỉ cấp cho người được Vua Caelor của Sylvalen viết thư giới thiệu. Không có thư thì quay về đi.'], () => { if (!SaveManager.flag('dawnlight_refused')) { SaveManager.set_flag('dawnlight_refused', true); this.ch.hud.toast('Nhật ký: Giấy vào Trấn Dawnlight'); } });
  }
  /** Chế độ xây dựng: nhìn từ trên cao, không hạ nhà, dân đứng yên. */
  survey(mid, min) {
    this.show(true);
    this.hud.el.style.display = 'none';
    const m = this.local(mid, this.look), h = this.ch.camera.position.y, far = 60 + h * 2.2;
    if (!this.seen || this.seen[2] !== h || Math.hypot(this.seen[0] - m.x, this.seen[1] - m.z) > 3) { this.seen = [m.x, m.z, h]; this.batch.show(m.x, m.z + far, m.z - far, far, far); }
    this.batch.cutaway(0, { x: 0, y: 0, z: 1e5 }, 1, () => 0, true); this.was = false;
    if (this.stale) { this.crowd.settle(min); this.stale = false; }
    this.crowd.update(0, min, m, { position: this.local(this.ch.camera.position, this.cam.position) }, this.me);
  }
  /** Cả trấn cùng lúc, để chụp từ trên cao. */
  showAll() { this.show(true); this.batch.show(0, 400, -400, 900, 900); this.seen = null; }

  /** Đèn đường và cửa sổ theo giờ; list: các đèn đang tranh 8 chỗ sáng thật của cảnh (chapter1.js). */
  light(list, pos, day, min, fog) {
    if (!this.shown) return;
    const dark = 1 - day, h = min / 60, on = THREE.MathUtils.smoothstep(dark, 0.25, 0.8), g = this.group.position;
    night.uNight.value = on * (h > 21.5 ? Math.max(0.3, 0.8 - (h - 21.5) * 0.3) : h < 4 ? 0.22 : h < 7 ? 0.45 : 0.8);
    this.pools.material.opacity = on * 0.17; this.halo.material.opacity = on * 0.5; this.pools.visible = this.halo.visible = on > 0.01;
    this.smokeMat.uniforms.tone.value.copy(fog).lerp(this.white ??= new THREE.Color(1, 1, 1), 0.35 * day);
    if (on > 0.01) for (const [x, z, y, , col] of this.plan.lamps) {
      const d = (x + g.x - pos.x) ** 2 + (z + g.z - pos.z) ** 2;
      if (d < 500) { const c = col ? new THREE.Color(col) : LAMP; list.push([d - 64, new THREE.Vector3(x + g.x, y - 0.3, z + g.z + 0.35), c.clone().convertLinearToSRGB().toArray(), on * 3.4, 8, 1]); }
    }
  }
  dispose() { this.hud?.dispose(); this.crowd.dispose(); }
}
