// Hải chiến: Kael lái tàu mình mua ở xưởng ra khơi đánh tàu cướp biển. Máy quay cao chếch như ảnh mẫu của người chơi.
// Lái: WASD hướng nào tàu quay về hướng đó. Ngắm bằng chuột, làn ngắm bám vào tàu cướp ở gần; mạn tàu quay về mục tiêu thì nhiều pháo bắn được hơn.
import * as THREE from 'three';
import { preload, shared } from '../materials.js';
import { Q } from '../engine/game.js';
import { SurfSound, seaShot } from '../engine/audio.js';
import { FOES, TRIPS, fitted, patrol, shipOf } from './data.js';
import { Fx, floating } from './fx.js';
import { ISLES, SEA_ART, buildIsles, seaward, shoreAt } from './islands.js';
import { SeaHud, clock } from './seaHud.js';
import { Vessel, wrap } from './vessel.js';
import { buildWater } from './water.js';

const GRAV = 22, BALL = 46, EYE = [0, 62, 47], START = [4, 8];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class SeaScene {
  /** args: {trip: số chuyến (0..) hoặc 'patrol', ship: mã tàu, up: nâng cấp, hp: phần vỏ còn lại 0..1, done(kết quả)} */
  constructor(game, args = {}) {
    this.g = game;
    this.args = { trip: Q.has('trip') ? (Q.get('trip') === 'patrol' ? 'patrol' : Number(Q.get('trip'))) : 0, ship: Q.get('ship') || 'binhminh', up: Object.fromEntries(['gun', 'hull', 'sail'].map((k) => [k, Number(Q.get('up') || 0)])), hp: 1, ...args };
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 4, 700);
  }
  load() { return preload(SEA_ART); }

  start() {
    const g = this.g, s = this.scene, { trip, ship, up, hp } = this.args;
    this.job = trip === 'patrol' ? patrol(0) : TRIPS[trip];
    this.dusk = this.job.dusk ? 1 : 0;
    g.renderer.toneMapping = THREE.NeutralToneMapping;
    g.renderer.toneMappingExposure = 1;
    Object.assign(this.u = {}, Object.fromEntries(Object.entries(g.post.uniforms).filter(([k, v]) => typeof v.value === 'number' && k !== 'uTime').map(([k, v]) => [k, v.value])));
    this.tint = g.post.uniforms.grade_tint.value.clone();
    const set = { forest_depth: 0, daylight: 1, dof_strength: 0.25, bloom_strength: 0.16, bloom_threshold: 0.86, vignette_strength: 0.26, warmth: 0.02, mote_intensity: 0 };
    for (const k in set) g.post.uniforms[k].value = set[k];
    g.post.uniforms.grade_tint.value.set(1.02, 1, 0.97);
    this.sun = new THREE.DirectionalLight(this.dusk ? 0xffc596 : 0xfff2dc, this.dusk ? 3 : 3.5);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -72, right: 72, top: 62, bottom: -62, near: 10, far: 220 }); this.sun.shadow.bias = -0.001; this.sun.shadow.normalBias = 0.06;
    s.add(this.sun, this.sun.target, new THREE.HemisphereLight(this.dusk ? 0xc79ab0 : 0xd6e8ff, 0x2c4a52, this.dusk ? 1.5 : 1.9));
    s.background = new THREE.Color(0.01, 0.05, 0.12);
    const { field } = buildIsles(s);
    this.field = field;
    this.water = buildWater(s, field, this.dusk);
    this.fx = new Fx(s);
    this.surf = new SurfSound();
    this.stat = fitted(shipOf(ship), up);
    this.me = new Vessel(s, ship, this.stat, ...START, -0.5);
    this.me.hp = Math.max(1, Math.round(this.stat.hp * hp)); this.me.wait = 0;
    this.foes = []; this.balls = []; this.loot = []; this.bombs = []; this.gold = 0; this.kills = 0; this.t = 0; this.wave = 0; this.boost = 1;
    this.total = this.job.endless ? 0 : this.job.foes.length;
    if (this.job.ally) { this.ally = new Vessel(s, 'buon', { hp: 420, speed: 4.4, turn: 0.6, reload: 9, name: 'Tàu buôn Lục Bình' }, 4, 34, 0.2); this.ally.leg = 0; }
    this.job.foes.forEach((id, i) => this.spawn(id, 80 + i * 24, i));
    for (let i = 0; i < 9; i++) { const p = this.open(30, 230); this.drop(p.x, p.z); }
    this.lane = this.makeLane(0x56e0c4); this.lane.visible = true;
    this.hud = new SeaHud(() => this.askHome());
    this.look = this.me.pos.clone();
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); this.mouse = new THREE.Vector2(); this.point = new THREE.Vector3();
    const el = g.renderer.domElement;
    addEventListener('mousemove', this.onMove = (e) => { this.aimed = true; this.mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
    el.style.cursor = 'crosshair';
    this.camera.position.set(...EYE).add(this.look); this.camera.lookAt(this.look);
    this.hud.big(this.job.name, this.job.brief, 4.5);
    window.__sea = this;
    document.getElementById('ver')?.remove();
    if (g.scenes?.sea === SeaScene && !this.args.done) { g.ui.setVisible(false); g.ui.el.fade.style.opacity = 0; }
  }

  /** Gọi f sau s giây trong trận. */
  after(s, f) { this.plans.push({ at: this.t + s, f }); }

  // ------------------------------------------------------------ bày trận
  /** Chỗ nước trống cách tàu Kael từ a tới b mét. */
  open(a, b, near = this.me.pos) {
    for (let i = 0; i < 200; i++) { const t = Math.random() * 6.283, r = a + Math.random() * (b - a), x = near.x + Math.cos(t) * r, z = near.z + Math.sin(t) * r; if (Math.abs(x) < 270 && Math.abs(z) < 270 && shoreAt(x, z) > 14 && this.foes.every((f) => f.pos.distanceTo(this.point0.set(x, 0, z)) > 24)) return { x, z }; }
    return { x: 0, z: -40 };
  }
  point0 = new THREE.Vector3(); plans = [];
  spawn(id, far) { const p = this.open(far, far + 40), f = new Vessel(this.scene, id, FOES[id], p.x, p.z, Math.random() * 6.28); f.foe = 1; f.lane = this.makeLane(0xff5a3c); f.turnTo = Math.random() < 0.5 ? 1 : -1; f.bomb = 3 + Math.random() * 3; this.foes.push(f); return f; }
  drop(x, z, rich) { const m = floating(); m.position.set(x, 0, z); m.rotation.y = Math.random() * 6; this.scene.add(m); this.loot.push({ m, rich, t: Math.random() * 6 }); }
  makeLane(color) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, '#fff0'); gr.addColorStop(0.08, '#fff9'); gr.addColorStop(0.8, '#fff7'); gr.addColorStop(1, '#fff0');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 32); x.globalAlpha = 0.9; x.fillRect(0, 0, 128, 2); x.fillRect(0, 30, 128, 2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ map: SeaScene.laneTex ??= new THREE.CanvasTexture(c), color, transparent: true, depthWrite: false, opacity: 0.8 }));
    m.position.y = 0.3; m.renderOrder = 2; m.visible = false; this.scene.add(m);
    return m;
  }
  setLane(m, from, a, len, w) { m.position.set(from.x, 0.3, from.z); m.rotation.y = -a; m.scale.set(len, 1, w); }

  // ------------------------------------------------------------ bắn
  /** Hướng a so với mạn tàu v: bao nhiêu khẩu với tới, làn đạn rộng bao nhiêu. */
  broad(v, a) { const s = Math.abs(Math.sin(wrap(a - v.h))), n = s > 0.42 ? v.k.guns : Math.max(1, Math.ceil(v.k.guns * 0.34)); return { n, w: Math.max(2.2, (v.L * 0.5) * s) }; }
  volley(v, a, dist, foe) {
    const { n, w } = this.broad(v, a), c = Math.cos(a), s = Math.sin(a), T = Math.max(0.35, dist / BALL), ex = v.W * 0.5;
    for (let i = 0; i < n; i++) {
      const o = n > 1 ? (i / (n - 1) - 0.5) * w : 0, x = v.pos.x - s * o + c * ex, z = v.pos.z + c * o + s * ex, y = v.H * 0.75, m = new THREE.Mesh(this.fx.ballGeo, foe ? this.fx.hotMat : this.fx.ballMat), sc = foe ? 0.03 : 0.012;
      const b = { m, foe, own: v, dmg: v.k.dmg * (0.85 + Math.random() * 0.3), wait: i * 0.055, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(c * BALL + (Math.random() - 0.5) * BALL * sc * 2, (GRAV * T) / 2 - (y - 1) / T, s * BALL + (Math.random() - 0.5) * BALL * sc * 2), t: 0 };
      m.position.copy(b.p); m.visible = false; m.castShadow = true; this.scene.add(m); this.balls.push(b);
    }
    v.kick = (Math.sin(wrap(a - v.h)) > 0 ? -1 : 1) * 0.05 * Math.min(1.6, n / 3);
  }
  loud(p) { return Math.max(0, 1 - p.distanceTo(this.me.pos) / 130); }
  hurt(v, n, p) {
    if (v.sunk !== undefined || this.over) return;
    v.hp -= n; v.kick += (Math.random() - 0.5) * 0.12;
    // cả loạt đạn trúng cùng lúc cộng vào một con số
    if (v.sum && v.sum.t < 0.45) { v.sum.n += n; v.sum.t = 0.05; v.sum.d.textContent = `-${Math.round(v.sum.n)}`; } else { v.sum = this.hud.num(`-${Math.round(n)}`, p, v === this.me ? 'me' : '', 1.7); v.sum.n = n; }
    if (v === this.me) this.shake = Math.min(1.2, (this.shake ?? 0) + n * 0.03);
    if (v.hp <= 0) this.down(v);
  }
  down(v) {
    v.hp = 0; v.sink();
    for (let i = 0; i < (v.k.boss ? 12 : 6); i++) { const p = v.at((Math.random() - 0.5) * v.L * 0.8, (Math.random() - 0.5) * v.W * 0.6, 1.5); this.after(i * 0.14, () => { this.fx.blast(p.x, p.y, p.z, v.k.boss ? 2 : 1.4); seaShot('hit', this.loud(p)); }); }
    if (v === this.me) { this.end('sunk'); return; }
    if (v === this.ally) { this.end('lost'); return; }
    v.lane.visible = false; this.kills++;
    this.pay(v.k.gold, v.at(0, 0, 4));
    for (let i = 0; i < (v.k.crates ?? 0) + (Math.random() < 0.4 ? 1 : 0); i++) { const p = v.at((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12); this.drop(p.x, p.z, 1); }
    if (!this.job.endless && this.foes.every((f) => f.sunk !== undefined)) this.after(2.2, () => this.end('won'));
  }
  pay(n, p) { this.gold += n; this.hud.num(`+${n}`, p, '', 1.6); }

  // ------------------------------------------------------------ kết thúc chuyến
  askHome() {
    if (this.over || this.g.ui.busy) return;
    const left = this.job.endless ? 0 : this.foes.filter((f) => f.sunk === undefined).length;
    this.g.ui.choose('Quay mũi về cảng?', left ? `Còn ${left} tàu cướp. Về bây giờ thì chuyến này chưa xong, vàng đã nhặt vẫn giữ.` : 'Vàng đã nhặt vẫn giữ.', ['Đánh tiếp', 'Về cảng'], { cancelable: true }).then((i) => { if (i === 1) this.end('left'); });
  }
  end(how) {
    if (this.over) return;
    this.over = how; this.lane.visible = false; for (const f of this.foes) f.lane.visible = false;
    let bonus = 0;
    if (how === 'won') { bonus = this.args.again ? Math.round(this.job.reward * 0.04) * 10 : this.job.reward; if (bonus) this.pay(bonus, this.me.at(0, 0, 6)); }
    this.hud.big({ won: 'Thắng trận!', sunk: 'Tàu chìm!', lost: 'Tàu buôn đã chìm', late: 'Hết giờ', left: 'Về cảng' }[how], { won: `Thưởng ${bonus} vàng, cả chuyến được ${this.gold} vàng.`, sunk: 'Dân chài vớt cậu lên và kéo tàu về cảng.', lost: 'Lần này chưa giữ được người ta.', late: 'Bọn cướp đã chạy thoát vào sương.', left: `Mang về ${this.gold} vàng.` }[how], 6);
    this.after(how === 'won' ? 3.6 : how === 'left' ? 0.9 : 3.4, () => {
      const r = { how, gold: this.gold, kills: this.kills, hp: this.over === 'sunk' ? 0 : this.me.hp / this.stat.hp };
      if (this.args.done) this.args.done(r); else { this.after(1e9, () => {}); }
    });
  }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, paused) {
    if (paused || this.dead) return;
    this.t += dt;
    for (const q of this.plans.filter((e) => e.at <= this.t)) { this.plans.splice(this.plans.indexOf(q), 1); q.f(); if (this.dead) return; }
    shared.uCutR.value = 0;         // không khoét lỗ nhìn xuyên trong cảnh này
    this.sail(dt);
    for (const f of this.foes) this.think(f, dt);
    if (this.ally) this.trade(dt);
    this.bump();
    this.fly(dt);
    this.mortar(dt);
    this.gather(dt);
    if (this.job.endless && !this.over && this.foes.every((f) => f.sunk !== undefined)) { this.wave++; const n = Math.min(5, 1 + this.wave); for (let i = 0; i < n; i++) this.spawn(pick(['xuong', 'xuong', 'mui', ...(this.wave > 1 ? ['buomdo'] : []), ...(this.wave > 2 ? ['coi', 'buomdo'] : [])]), 80 + i * 14); if (this.wave > 1) this.hud.big(`Đợt ${this.wave}`, `${n} tàu cướp đang tới`); }
    for (let i = this.foes.length - 1; i >= 0; i--) if (this.foes[i].sunk > 5.5) { const f = this.foes[i]; f.free(); f.lane.removeFromParent(); this.foes.splice(i, 1); }
    if (this.job.time && !this.over && this.t > this.job.time * 60) this.end('late');
    this.view(dt);
    this.fx.update(dt, this.look, this.t);
    this.panel(dt);
    this.surf.set(0.75, 0.5 + 0.5 * Math.sin(this.t * 0.9));
  }
  sail(dt) {
    const me = this.me, g = this.g, ax = this.over ? { x: 0, z: 0 } : g.axis(), on = ax.x || ax.z;
    if (me.sunk !== undefined) { me.sunk += dt; me.move(dt); return; }
    if (on) me.want = Math.atan2(ax.z, ax.x);
    else me.want = me.h;
    me.gas = on ? 1 : 0.18 * (me.v > 1);
    const full = g.down('ShiftLeft', 'ShiftRight') && on && this.boost > 0.02;
    this.boost = Math.min(1, Math.max(0, this.boost + dt * (full ? -0.28 : 0.13)));
    const hit = me.move(dt, full ? 1.55 : 1);
    if (hit > 4 && this.t > (this.graze ?? 0)) { this.graze = this.t + 1.2; this.hurt(me, hit * 1.2, me.at(me.L * 0.4, 0, 2)); seaShot('hit', 0.6); for (let i = 0; i < 3; i++) { const p = me.at(me.L * 0.4, 0, 1); this.fx.chip(p.x, p.y, p.z); } }
    if (hit < 0 && this.t > (this.edge ?? 0)) { this.edge = this.t + 8; this.hud.big('Ngoài kia là sương mù', 'Quay lại thôi, chưa có hải đồ cho vùng đó.'); }
    // ngắm: chuột chỉ đâu bắn đó, gần tàu cướp nào thì đón đầu tàu ấy; không dùng chuột thì tự ngắm tàu gần nhất
    me.wait = Math.max(0, me.wait - dt);
    let best = null, score = 1e9;
    if (this.aimed) { this.ray.setFromCamera(this.mouse, this.camera); this.ray.ray.intersectPlane(this.plane, this.point); }
    for (const f of this.foes) { if (f.sunk !== undefined) continue; const d = f.pos.distanceTo(me.pos); if (d > 78) continue; const s = this.aimed ? f.pos.distanceTo(this.point) : d; if (this.aimed && s > f.L * 0.75 + 5) continue; if (s < score) { score = s; best = f; } }
    const to = this.aimed ? this.point.clone() : this.point0.copy(best ? best.pos : me.at(40, 0)).clone();
    if (best) { const T = me.pos.distanceTo(best.pos) / BALL; to.copy(best.pos).addScaledVector(best.vel, T); }
    const a = Math.atan2(to.z - me.pos.z, to.x - me.pos.x), dist = Math.min(70, Math.max(9, Math.hypot(to.z - me.pos.z, to.x - me.pos.x)));
    this.mark = best;
    const { w } = this.broad(me, a);
    this.lane.visible = !this.over;
    this.setLane(this.lane, me.pos, a, dist + 5, w + 1.6); this.lane.material.opacity = me.wait > 0 ? 0.3 : 0.75;
    if (!this.over && me.wait <= 0 && (g.mouse.left || g.down('Space'))) { me.wait = this.stat.reload; this.volley(me, a, dist, false); }
  }
  think(f, dt) {
    if (f.sunk !== undefined) { f.sunk += dt; f.move(dt); if (Math.random() < dt * 5) { const p = f.at((Math.random() - 0.5) * f.L, 0); this.fx.ripple(p.x, p.z, 0.5, 3.5, 1); } return; }
    const k = f.k, prey = this.ally && this.ally.sunk === undefined && f.pos.distanceTo(this.ally.pos) < f.pos.distanceTo(this.me.pos) * 0.8 ? this.ally : this.me, dx = prey.pos.x - f.pos.x, dz = prey.pos.z - f.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dz, dx), calm = this.over || prey.sunk !== undefined;
    // xa thì áp lại, gần thì chạy vòng quanh để chĩa mạn, quá gần thì tách ra
    let want = to; f.gas = 1;
    if (calm) { want = f.h; f.gas = 0.3; } else if (d < k.keep * 1.45) { const lean = THREE.MathUtils.clamp((k.keep - d) / k.keep, -0.55, 1); want = to + f.turnTo * (Math.PI / 2 + lean * 1.1); f.gas = 0.72; }
    if ((f.think = (f.think ?? 0) - dt) <= 0) { f.think = 6 + Math.random() * 7; if (Math.random() < 0.35) f.turnTo *= -1; }
    let vx = Math.cos(want), vz = Math.sin(want);
    for (const [r, s] of [[13, 0], [24, 0], [16, 9], [16, -9]]) { const p = f.at(r, s), q = shoreAt(p.x, p.z); if (q < 9) { const o = seaward(p.x, p.z), w = (9 - q) * 0.32; vx += o.x * w; vz += o.y * w; if (s) f.turnTo = f.turnTo; } }
    for (const o of [...this.foes, this.me, this.ally]) { if (!o || o === f || o.sunk !== undefined) continue; const e = f.pos.distanceTo(o.pos), m = (f.L + o.L) * 0.55; if (e < m) { vx += ((f.pos.x - o.pos.x) / e) * (1 - e / m) * 2.4; vz += ((f.pos.z - o.pos.z) / e) * (1 - e / m) * 2.4; } }
    f.want = Math.atan2(vz, vx);
    f.move(dt);
    f.wait -= dt; f.bomb -= dt;
    if (calm) { f.lane.visible = false; f.aim = null; return; }
    if (k.call && !f.called && f.hp < f.max * 0.55) { f.called = true; for (const id of k.call) this.spawn(id, 70); this.total += k.call.length; this.hud.big('Chúng gọi thêm tàu!', '', 2); }
    if (k.mortar && f.bomb <= 0 && d < 74) { f.bomb = k.reload + (k.boss ? 3 : 0) + Math.random(); const n = k.boss ? k.mortar + 1 : 1; for (let i = 0; i < n; i++) { const r = i ? 9 : 2.5, t = Math.random() * 6.28; this.bombs.push({ x: prey.pos.x + prey.vel.x * 1.3 + Math.cos(t) * r, z: prey.pos.z + prey.vel.z * 1.3 + Math.sin(t) * r, t: 0, T: 1.9 + i * 0.22, dmg: k.boss ? 24 : k.dmg, from: f.at(0, 0, 3), own: f }); } }
    if (!k.guns) return;
    // báo trước: làn đỏ hiện nửa giây rồi mới khai hoả
    if (f.aim) {
      f.aim.t -= dt;
      this.setLane(f.lane, f.pos, f.aim.a, f.aim.d + 4, f.aim.w + 1); f.lane.visible = true; f.lane.material.opacity = 0.35 + 0.35 * Math.sin(f.aim.t * 26) ** 2;
      if (f.aim.t <= 0) { this.volley(f, f.aim.a, f.aim.d, true); f.aim = null; f.lane.visible = false; f.wait = k.reload * (0.9 + Math.random() * 0.35); }
    } else if (f.wait <= 0 && d < k.range && Math.abs(Math.sin(wrap(to - f.h))) > (k.guns === 1 ? 0.1 : 0.55)) {
      const T = d / BALL + 0.6, miss = 2.5 + Math.random() * 3.5, x = prey.pos.x + prey.vel.x * T * 0.8 + (Math.random() - 0.5) * miss * 2, z = prey.pos.z + prey.vel.z * T * 0.8 + (Math.random() - 0.5) * miss * 2, a = Math.atan2(z - f.pos.z, x - f.pos.x);
      f.aim = { a, d: Math.hypot(x - f.pos.x, z - f.pos.z), w: this.broad(f, a).w, t: 0.6 };
    }
  }
  /** Tàu buôn đi vòng quanh các mốc giữa vùng khơi. */
  trade(dt) {
    const a = this.ally, legs = [[96, 10], [96, -110], [0, -78], [-6, 34]];
    if (a.sunk !== undefined) { a.sunk += dt; a.move(dt); return; }
    const [x, z] = legs[a.leg], d = Math.hypot(x - a.pos.x, z - a.pos.z);
    if (d < 14) a.leg = (a.leg + 1) % legs.length;
    let vx = (x - a.pos.x) / d, vz = (z - a.pos.z) / d;
    const p = a.at(16), q = shoreAt(p.x, p.z); if (q < 10) { const o = seaward(p.x, p.z); vx += o.x * (10 - q) * 0.3; vz += o.y * (10 - q) * 0.3; }
    a.want = Math.atan2(vz, vx); a.gas = 1; a.move(dt);
  }
  /** Hai thân tàu chạm nhau thì đẩy ra; húc mạnh thì cả hai cùng vỡ ván. */
  bump() {
    const all = [this.me, this.ally, ...this.foes].filter((v) => v && v.sunk === undefined);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], reach = (a.L + b.L) / 2;
      if (a.pos.distanceTo(b.pos) > reach) continue;
      for (const [p, q] of [[a, b], [b, a]]) for (const d of [0.46, 0.2, -0.1, -0.4]) {
        const c = p.at(p.L * d);
        if (!q.inside(c.x, c.z, p.W * 0.35)) continue;
        const n = this.point0.copy(p.pos).sub(q.pos).setY(0).normalize(), rel = -(p.vel.x - q.vel.x) * n.x - (p.vel.z - q.vel.z) * n.z;
        p.pos.addScaledVector(n, 0.12); q.pos.addScaledVector(n, -0.12);
        if (rel > 0) { p.push.addScaledVector(n, rel * 0.3); q.push.addScaledVector(n, -rel * 0.3); p.v *= 0.9; q.v *= 0.95; }
        if (rel > 5 && this.t > (p.ram ?? 0) && (p.foe !== q.foe)) { p.ram = q.ram = this.t + 1.5; seaShot('hit', this.loud(c)); this.fx.blast(c.x, 1.5, c.z, 0.8); this.hurt(q, rel * 2.2, q.at(0, 0, 4)); this.hurt(p, rel * 1.1, p.at(0, 0, 4)); }
        break;
      }
    }
  }
  fly(dt) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.wait > 0) { if ((b.wait -= dt) > 0) continue; b.m.visible = true; const a = Math.atan2(b.v.z, b.v.x); this.fx.muzzle(b.p.x, b.p.y, b.p.z, a, 0.9); seaShot('gun', this.loud(b.p) * 0.9); }
      // chia nhỏ bước để đạn không xuyên qua tàu nhỏ
      let gone = false;
      for (let n = 0; n < 3 && !gone; n++) {
        const h = dt / 3; b.v.y -= GRAV * h; b.p.addScaledVector(b.v, h);
        if (b.p.y < 4.4) for (const v of b.foe ? [this.me, this.ally] : this.foes) if (v && v !== b.own && v.sunk === undefined && b.p.y < v.H + 1.2 && v.inside(b.p.x, b.p.z)) { this.fx.blast(b.p.x, Math.max(1.2, b.p.y), b.p.z, v.sum?.t < 0.4 ? 0.9 : 1.75); seaShot('hit', this.loud(b.p)); this.hurt(v, b.dmg, this.point0.set(b.p.x, 4, b.p.z)); gone = true; break; }
        if (!gone && b.p.y < 0.1) { gone = true; if (shoreAt(b.p.x, b.p.z) > 0) { this.fx.splash(b.p.x, b.p.z); seaShot('splash', this.loud(b.p) * 0.5); } else this.fx.puff('dark', b.p.x, 1, b.p.z, { s1: 2.4, life: 0.6 }); }
        if (!gone && b.p.y < 4 && shoreAt(b.p.x, b.p.z) < -2) { gone = true; this.fx.puff('white', b.p.x, b.p.y, b.p.z, { s1: 3, life: 0.6 }); }
      }
      if (gone) { b.m.removeFromParent(); this.balls.splice(i, 1); } else b.m.position.copy(b.p);
    }
  }
  /** Đạn cối: vòng đỏ hiện trên mặt nước chỗ đạn sắp rơi. */
  mortar(dt) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      if (!b.m) { b.m = new THREE.Mesh(this.fx.ballGeo, this.fx.hotMat); b.m.scale.setScalar(1.9); this.scene.add(b.m); this.fx.ripple(b.x, b.z, 7, 5.5, b.T, 0xff5a3c, true); this.fx.muzzle(b.from.x, 4, b.from.z, 0, 1.2); seaShot('gun', this.loud(b.from)); }
      b.t += dt; const k = Math.min(1, b.t / b.T);
      b.m.position.set(b.from.x + (b.x - b.from.x) * k, 3 + Math.sin(k * Math.PI) * 24, b.from.z + (b.z - b.from.z) * k);
      if (k < 1) continue;
      this.fx.splash(b.x, b.z, 2.1); this.fx.blast(b.x, 1, b.z, 1.4); seaShot('hit', this.loud(b.m.position)); b.m.removeFromParent(); this.bombs.splice(i, 1);
      for (const v of [this.me, this.ally]) if (v && v.inside(b.x, b.z, 4)) this.hurt(v, b.dmg, v.at(0, 0, 4));
    }
  }
  gather() {
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const l = this.loot[i], p = l.m.position;
      p.y = Math.sin(this.t * 1.5 + l.t) * 0.16; l.m.rotation.z = Math.sin(this.t + l.t) * 0.09;
      if (this.over || !this.me.inside(p.x, p.z, 2.6)) continue;
      const me = this.me, fix = me.hp < me.max * 0.75 && Math.random() < 0.6;
      if (fix) { const n = Math.round(me.max * 0.14); me.hp = Math.min(me.max, me.hp + n); this.hud.num(`+${n} vỏ tàu`, p.clone().setY(3), 'heal', 1.2); } else this.pay(Math.round((l.rich ? 24 : 10) + Math.random() * 16), p.clone().setY(3));
      l.m.removeFromParent(); this.loot.splice(i, 1);
    }
  }
  view(dt) {
    const me = this.me, lead = this.look0 ??= new THREE.Vector3();
    lead.lerp(this.point0.set(me.vel.x * 0.7, 0, me.vel.z * 0.7), Math.min(1, dt * 1.2));
    this.look.copy(me.pos).add(lead);
    this.shake = Math.max(0, (this.shake ?? 0) - dt * 2.2);
    const s = this.shake * 0.6, far = Math.max(1, 1.25 * (1.6 / this.camera.aspect) ** 0.5) * (this.args.zoom ?? 1);
    this.camera.position.set(EYE[0], EYE[1], EYE[2]).multiplyScalar(far).add(this.look); this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s;
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    this.sun.target.position.copy(this.look); this.sun.position.copy(this.look).add(this.dusk ? this.point0.set(-80, 46, 24) : this.point0.set(-46, 78, 34));
    for (const f of this.foes) f.mesh.visible = f.wake.mesh.visible = f.pos.distanceTo(this.look) < 110;
  }
  panel(dt) {
    const h = this.hud, me = this.me, list = [], left = this.foes.filter((f) => f.sunk === undefined);
    h.set('name', this.job.name);
    h.set('n', this.job.endless ? `${this.kills}` : `${this.kills}/${this.total}`);
    h.set('t', this.job.time ? `còn ${clock(this.job.time * 60 - this.t)}` : `tàu cướp đã chìm`);
    h.hull(this.stat.name, me.hp, me.max, 1 - me.wait / this.stat.reload);
    for (const f of left) list.push({ key: f, p: f.at(0, 0, f.L * 0.72), f: f.k.boss ? null : f.hp / f.max, cls: '' });
    if (this.ally?.sunk === undefined && this.ally) list.push({ key: this.ally, p: this.ally.at(0, 0, 12), f: this.ally.hp / this.ally.max, cls: 'ally' });
    h.track(this.over ? [] : list, this.camera);
    h.boss(left.find((f) => f.k.boss && f.pos.distanceTo(me.pos) < 110) ?? null);
    h.update(dt, this.camera);
    if (this.t > 22 && h.q.tip.style.opacity !== '0') { h.q.tip.style.transition = 'opacity 1s'; h.q.tip.style.opacity = '0'; }
    if (this.g.hit('KeyH', 'Escape')) this.askHome();
  }

  dispose() {
    this.dead = true;
    removeEventListener('mousemove', this.onMove);
    const g = this.g;
    g.renderer.domElement.style.cursor = '';
    if (this.tint) g.post.uniforms.grade_tint.value.copy(this.tint);
    for (const k in this.u ?? {}) g.post.uniforms[k].value = this.u[k];
    this.hud?.free(); this.surf?.stop(); this.field?.dispose();
    // hình khối dùng chung với bản đồ lớn bị dọn ở đây thì lần vẽ sau tự nạp lại lên card
    this.scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.sun?.dispose();
    g.renderer.renderLists.dispose();
  }
}
export { ISLES };
