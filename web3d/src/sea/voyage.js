// Lái tàu ngoài khơi, ngay trong bản đồ của Chương 1: Kael bước lên con tàu đang đậu là cầm lái, máy quay lùi lên cao; lái về bến thì xuống tàu.
// Lái như lái xe: W chạy tới theo mũi tàu, S hãm rồi lùi, A và D bẻ lái (Vessel.drive). Ngắm bằng chuột, làn ngắm bám vào tàu cướp ở gần; mạn tàu quay về mục tiêu thì nhiều pháo bắn được hơn.
// Mọi thứ nằm trong một nhóm soi gương theo x (bản đồ Chương 1 đang lật trái phải), nên ở đây +x là -x của bản đồ; ra màn hình là trái hay phải thì hỏi `side`.
import * as THREE from 'three';
import { edge, floor, shore } from '../bengio/plan.js';
import { ITEMS } from '../ch1/gameState.js';
import { tree } from '../ch1/gd.js';
import { mirror } from '../engine/mirror.js';
import { seaShot } from '../engine/audio.js';
import { LAND } from '../map/frontier.js';
import { BEACH, SEA } from '../map/sea.js';
import { CELL } from '../map/terrain.js';
import { shared } from '../materials.js';
import { seaSpot } from '../map/spots.js';
import { FOES, PARTS, LAIRS, ROAM, TREASURE, angrier, far, fitted, shipOf, spoils, veteran } from './data.js';
import { Fx, floating } from './fx.js';
import { HALF_MAP, MID, isles, raise, readIsles, seaward, shoreAt, survey } from './islands.js';
import { SeaHud } from './seaHud.js';
import { Vessel, wrap } from './vessel.js';
import { buildWater } from './water.js';
import { Wind } from './wind.js';
import { pad } from '../engine/gamepad.js';

const GRAV = 22, BALL = 46, EYE = [0, 62, 47], FOV = 34, HARBOUR_SAFE = 62, DASH = { k: 1.6, secs: 4, rest: 12 }, ease = (k) => k * k * (3 - 2 * k), clamp = THREE.MathUtils.clamp;

export class Voyage {
  /** o: {berth: {x, z, h} chỗ tàu đậu (toạ độ biển), ship, up, hp 0..1, onEarn(vàng, vật phẩm, linh kiện), boss(mã trùm) → {n: đã hạ mấy lần, ready: đã trở lại chưa}, onBoss(mã trùm), onEnd(kết quả);
   * phần truyện (tale.js): flag, relic(mã trùm) → thứ thêm trong rương, hunt() đang đi tìm Hắc Kình, hail() nó thấy cờ sao, parley() nó hết đường đánh} */
  constructor(ch, o) {
    this.ch = ch; this.g = ch.g; this.o = o;
    const s = this.scene = new THREE.Group();
    s.name = 'ngoài khơi'; s.position.y = -SEA; s.scale.x = -1; ch.scene.add(s); s.updateMatrixWorld(true);
    if (readIsles(ch.map.objects)) Voyage.field = null;
    this.field = Voyage.field ??= this.chart();
    s.add(isles()); raise(o.berth.x, o.berth.z, 190, 99);
    this.water = buildWater(s, this.field);
    this.fx = new Fx(s); this.wind = new Wind(s, ch.weather); this.dash = 0; this.rest = 0;
    this.stat = fitted(shipOf(o.ship), o.up); this.stat.look += o.flag ?? '';
    const crew = this.crewed = o.crew ?? {}; this.stat.reload *= crew.reload ?? 1; this.stat.turn *= crew.helm ?? 1;      // thủy thủ đoàn (crew/quest.js)
    this.me = new Vessel(s, o.ship, this.stat, o.berth.x, o.berth.z, o.berth.h);
    this.me.hp = Math.max(1, Math.round(this.stat.hp * o.hp)); this.me.wait = 0;
    this.home = new THREE.Vector3(o.berth.x, 0, o.berth.z);
    this.foes = []; this.balls = []; this.loot = []; this.bombs = []; this.plans = []; this.kills = 0; this.t = 0; this.k = 0; this.near = null;
    this.bands = ROAM.map(([x, z, ids], i) => ({ ...seaSpot(`cướp/${i}`, x, z), ids, gone: -1e3 }));
    this.patrol();
    this.lairs = LAIRS.map((r) => ({ ...seaSpot(`hang/${r.id}`, ...r.at), boss: r, ids: [r.id, ...r.guard] })); this.look4 = 0;
    for (let i = 0; i < 60 + (crew.wrecks ?? 0); i++) { const p = this.open(MID.x, MID.z, 0, HALF_MAP * 1.3); if (p) this.drop('crate', p.x, p.z, { gold: 10 + Math.round(Math.random() * 14), keep: 1 }); }
    this.lane = this.makeLane(0x56e0c4); this.spot = this.fx.disc(0x8af5dc);
    this.hud = new SeaHud(this); 
    this.look = this.me.pos.clone(); this.lead = new THREE.Vector3(); this.cam = { p: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), m: new THREE.Matrix4() };
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), SEA); this.mouse = new THREE.Vector2(); this.point = new THREE.Vector3();
    addEventListener('mousemove', this.onMove = (e) => { this.aimed = true; this.mouse.set(((e.clientX / innerWidth) * 2 - 1) * mirror.k, 1 - (e.clientY / innerHeight) * 2); });
    this.g.renderer.domElement.style.cursor = 'crosshair';
    this.spr = ch.host._player_spr;
    window.__sea = this;
  }

  // ------------------------------------------------------------ hải đồ
  /** Ảnh đo bờ giữ lại cho các chuyến sau; mở F2 sửa bản đồ thì bỏ (scenes/chapter1.js, openEditor). */
  static field = null;
  /** Bờ thật của bản đồ, sàn và thuyền neo của làng chài. */
  chart() {
    const T = this.ch.map.terrain, town = this.ch.towns.get('bengio'), g = town.group.position, boats = town.plan.items.filter((q) => q.bob !== undefined && !q.off && !/phao/.test(q.id)), at = (x) => x + g.x;
    const dry = (x, z) => {
      if (edge(at(x), z - g.z) < 4) return shore(at(x), z - g.z) < BEACH;
      if (-x < LAND.x0 + 1 || z > LAND.z1 - 1) return false;
      return !T.get(Math.round(-x / CELL), Math.round(z / CELL))?.w;
    };
    const stuck = (x, z) => edge(at(x), z - g.z) < 12 && (floor(at(x), z - g.z) !== null || boats.some((q) => Math.hypot(q.x - at(x), q.z + g.z - z) < (q.id === 'gò cọ' ? 2.4 : 1.6)));
    return survey(dry, stuck);
  }
  /** Gọi f sau s giây. */
  after(s, f) { this.plans.push({ at: this.t + s, f }); }
  point0 = new THREE.Vector3();
  /** Chỗ nước trống cách (x, z) từ a tới b mét. */
  open(x0, z0, a, b) {
    for (let i = 0; i < 160; i++) { const t = Math.random() * 6.283, r = a + Math.random() * (b - a), x = x0 + Math.cos(t) * r, z = z0 + Math.sin(t) * r, m = HALF_MAP - 24; if (Math.abs(x - MID.x) < m && Math.abs(z - MID.z) < m && shoreAt(x, z) > 13 && this.foes.every((f) => Math.hypot(f.pos.x - x, f.pos.z - z) > 20)) return { x, z }; }
    return null;
  }
  spawn(id, x, z, a, b, band, k = FOES[id]) {
    const p = this.open(x, z, a, b) ?? this.open(x, z, 0, 90); if (!p) return null;
    const f = new Vessel(this.scene, id, k, p.x, p.z, Math.random() * 6.28);
    f.foe = 1; f.band = band; f.lane = this.makeLane(0xff5a3c); f.turnTo = Math.random() < 0.5 ? 1 : -1; f.bomb = 3 + Math.random() * 3; f.calm = 0; this.foes.push(f);
    return f;
  }
  /** Một toán cướp ra lại chỗ của nó. */
  muster(b) { b.mad = false; b.here = true; const hard = far(b.x, b.z); for (const id of b.rest ?? b.ids) this.spawn(id, b.x, b.z, 0, 26, b, hard ? veteran(FOES[id]) : FOES[id]); }
  /** Biển rộng nên chỉ thả những toán ở gần Kael; bỏ đi xa thì cất đi, nhớ còn những tàu nào. Chìm hết thì 110 giây sau có toán khác. */
  patrol() {
    for (const b of this.bands) {
      const d = Math.hypot(b.x - this.me.pos.x, b.z - this.me.pos.z);
      if (b.gone > -1e3) { if (this.t - b.gone > 110 && d > 175) { b.gone = -1e3; b.rest = null; b.here = false; } else continue; }
      if (!b.here) { if (d < 280) this.muster(b); } else if (d > 360) {
        const crew = this.crew(b); if (crew.some((f) => f.pos.distanceTo(this.me.pos) < 260)) continue;
        b.rest = crew.map((f) => f.id); b.here = false; for (const f of crew) this.scrap(f);
      }
    }
  }
  /** Trùm nằm ở hang của nó (LAIRS); hạ rồi thì đến hẹn lại về, khi Kael còn ở xa. */
  revenge() {
    for (const b of this.lairs) {
      if (b.out || Math.hypot(b.x - this.me.pos.x, b.z - this.me.pos.z) < 150) continue;
      const { n, ready } = this.o.boss(b.boss.id); if (!ready) continue;
      b.out = true; b.mad = false;
      for (const id of b.ids) this.spawn(id, b.x, b.z, 0, 30, b, id === b.boss.id ? angrier(FOES[id], n, n ? b.boss.name : FOES[id].name) : FOES[id]);
    }
  }
  crew(b) { return this.foes.filter((f) => f.band === b && f.sunk === undefined); }
  drop(kind, x, z, o = {}) { const m = floating(kind); m.position.set(x, -2.4, z); m.rotation.y = kind === 'chest' ? Math.random() * 0.8 - 0.4 : Math.random() * 6; if (kind === 'chest') m.scale.setScalar(o.big ? 3.2 : 2.5); else if (kind === 'wreck') m.scale.setScalar(1.4); this.scene.add(m); this.loot.push({ m, kind, t: this.t, p: Math.random() * 6, ...o }); }
  makeLane(color) {
    const m = new THREE.Mesh(Voyage.laneGeo ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: shared.uTime, tint: { value: new THREE.Color(color) }, size: { value: new THREE.Vector2(1, 1) }, load: { value: 1 }, on: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // đo bằng mét: x dọc làn từ mạn tàu ra, y ngang làn. load 0..1: pháo nạp tới đâu làn sáng tới đó
      fragmentShader: /* glsl */`uniform float uTime, load, on; uniform vec3 tint; uniform vec2 size; varying vec2 vU;
        void main(){
          vec2 p = vec2(vU.x * size.x, abs(vU.y - 0.5) * size.y); float half_w = size.y * 0.5, rim = half_w - p.y, far = size.x - p.x;
          float inn = smoothstep(0.0, 5.0, p.x), out_ = smoothstep(0.0, 3.2, far), ready = 1.0 - smoothstep(load - 0.02, load + 0.02, vU.x);
          float fill = 0.12 + 0.2 * vU.x, line = 1.0 - smoothstep(0.1, 0.24, abs(rim - 0.2)), halo = exp(-rim * 1.6) * 0.3;
          // mũi tên mảnh trôi dần về phía đích
          float v = fract((p.x + p.y * 0.55) / 7.0 - uTime * 0.85), arrow = smoothstep(0.86, 0.95, v) * (1.0 - smoothstep(0.96, 1.0, v)) * smoothstep(0.5, 1.4, rim) * (0.12 + 0.3 * vU.x);
          float a = (fill + halo + line * 0.75 + arrow * ready) * inn * out_ * mix(0.45, 1.0, ready) * on;
          gl_FragColor = vec4(mix(tint, vec3(1.0), line * 0.35 + arrow * 0.4) * (0.75 + 0.35 * line), clamp(a, 0.0, 0.95));
        }`,
    }));
    m.renderOrder = 2; m.visible = false; this.scene.add(m);
    return m;
  }
  setLane(m, from, a, len, w, load = 1, on = 1) { const u = m.material.uniforms; m.position.set(from.x, 0.45, from.z); m.rotation.y = -a; m.scale.set(len, 1, w); u.size.value.set(len, w); u.load.value = load; u.on.value = on; }
  /** Chỗ loạt đạn sẽ rơi: vành ngắm dẹt theo bề ngang làn. */
  setSpot(x, z, a, w, on) { const m = this.spot; m.position.set(x, 0.5, z); m.rotation.y = -a; m.scale.set(2.6, 1, Math.max(2.6, w * 0.5)); m.material.opacity = on; }

  // ------------------------------------------------------------ bắn
  /** Hướng a so với mạn tàu v: bao nhiêu khẩu với tới, làn đạn rộng bao nhiêu. */
  broad(v, a) { const s = Math.abs(Math.sin(wrap(a - v.h))), n = s > 0.42 ? v.k.guns : Math.max(1, Math.ceil(v.k.guns * 0.34)); return { n, w: Math.max(2.2, (v.L * 0.5) * s) }; }
  volley(v, a, dist, foe) {
    const { n, w } = this.broad(v, a), c = Math.cos(a), s = Math.sin(a), T = Math.max(0.35, dist / BALL), ex = v.W * 0.5;
    for (let i = 0; i < n; i++) {
      const o = n > 1 ? (i / (n - 1) - 0.5) * w : 0, x = v.pos.x - s * o + c * ex, z = v.pos.z + c * o + s * ex, y = v.H * 0.75, m = new THREE.Mesh(this.fx.ballGeo, foe ? this.fx.hotMat : this.fx.ballMat), sc = foe ? 0.03 : 0.012;
      const b = { m, foe, own: v, dmg: v.k.dmg * (foe ? this.crewed.pirates ?? 1 : 1) * (0.85 + Math.random() * 0.3), wait: 0.001 + i * 0.055, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(c * BALL + (Math.random() - 0.5) * BALL * sc * 2, (GRAV * T) / 2 - (y - 1) / T, s * BALL + (Math.random() - 0.5) * BALL * sc * 2), t: 0 };
      m.position.copy(b.p); m.visible = false; m.castShadow = true; this.scene.add(m); this.balls.push(b);
    }
    v.kick = (Math.sin(wrap(a - v.h)) > 0 ? -1 : 1) * 0.05 * Math.min(1.6, n / 3);
  }
  loud(p) { return Math.max(0, 1 - p.distanceTo(this.me.pos) / 130); }
  hurt(v, n, p) {
    if (v.sunk !== undefined || this.over || this.truce) return;
    if (v === this.me) this.struck = this.t;
    v.hp -= n; v.kick += (Math.random() - 0.5) * 0.12;
    if (v.foe && v.pos.distanceTo(this.home) > HARBOUR_SAFE) this.rouse(v);
    // cả loạt đạn trúng cùng lúc cộng vào một con số
    if (v.sum && v.sum.t < 0.45) { v.sum.n += n; v.sum.t = 0.05; v.sum.d.textContent = `-${Math.round(v.sum.n)}`; } else { v.sum = this.hud.num(`-${Math.round(n)}`, p, v === this.me ? 'me' : '', 1.7); v.sum.n = n; }
    if (v === this.me) this.shake = Math.min(1.2, (this.shake ?? 0) + n * 0.03);
    if (v.hp <= 0) { if (v.id === 'hackinh' && this.o.hunt?.()) this.parley(v); else this.down(v); }
  }
  /** Một tàu thấy Kael thì cả toán cùng quay lại đánh. */
  rouse(f) { if (f.band?.boss?.id === 'hackinh' && !this.hailed && this.o.hunt?.()) { this.hailed = true; this.after(1.2, () => { if (!this.over && !this.docking) this.o.hail(); }); } if (f.band) for (const q of this.crew(f.band)) q.mad = true; f.mad = true; }
  /** Hắc Kình ngừng bắn để Kael nói chuyện với người cầm lái, xong mới chìm. Trong lúc đó không ai trúng đạn. */
  async parley(v) {
    this.truce = true; v.hp = 1; v.gas = 0;
    for (const f of this.foes) { f.aim = null; f.lane.visible = false; f.mad = false; f.calm = 40; }
    const end = await this.o.parley(); if (this.dead) return;
    if (end === 'biển') { const a = Math.atan2(v.pos.z - this.me.pos.z, v.pos.x - this.me.pos.x); this.volley(this.me, a, v.pos.distanceTo(this.me.pos), false); }
    this.after(1.4, () => { this.down(v); this.hud.big('Sao Mai chìm xuống', 'Mấy chiếc xuồng chở thủy thủ chèo về phía bến.', 5); });
    this.after(6, () => { this.truce = false; });
  }
  down(v) {
    v.hp = 0; v.sink();
    for (let i = 0; i < (v.k.boss ? 12 : 6); i++) { const p = v.at((Math.random() - 0.5) * v.L * 0.8, (Math.random() - 0.5) * v.W * 0.6, 1.5); this.after(i * 0.14, () => { this.fx.blast(p.x, p.y, p.z, v.k.boss ? 2 : 1.4); seaShot('hit', this.loud(p)); }); }
    if (v === this.me) { this.sunk(); return; }
    v.lane.visible = false; this.kills++; if (this.o.onSink?.()) this.after(3, () => this.hud.big('Về bến thôi', '', 3));
    this.after(2, () => this.wreck(v));
    if (v.k.boss) this.o.onBoss(v.id);
    const b = v.band;
    if (b?.boss) { if (!this.crew(b).length) b.out = false; }
    else if (b && !this.crew(b).length) b.gone = this.t;
  }
  scrap(f) { f.free(); f.lane.removeFromParent(); this.foes.splice(this.foes.indexOf(f), 1); }
  /** Hai giây sau khi tàu chìm: mảnh xác và rương báu nổi lên quanh chỗ ấy. */
  wreck(v) {
    const boss = v.k.boss, items = {}, out = (r) => { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, x = v.pos.x + Math.cos(a) * r, z = v.pos.z + Math.sin(a) * r; if (shoreAt(x, z) > 4.5) return { x, z }; } return this.open(v.pos.x, v.pos.z, 0, 40) ?? v.pos; };
    for (const [k, id] of TREASURE) if (boss || Math.random() < k) items[id] = (items[id] ?? 0) + (boss && id === 'potion' ? 3 : 1);
    const c = out(v.W * 0.7 + 1.5);
    this.drop('chest', c.x, c.z, { gold: v.k.gold, items, parts: spoils(v.id, v.k.old ? 1 : 0), big: boss, tell: this.o.relic?.(v.id) });
    for (let i = 0; i < 2 + (v.k.crates ?? 0); i++) { const p = out(v.W * 0.6 + 2.5 + Math.random() * 6), wood = i % 2 === 0; this.drop(wood ? 'wreck' : 'crate', p.x, p.z, wood ? { fix: 0.06, parts: Math.random() < 0.2 ? { plank: 1 } : null } : { gold: 12 + Math.round(Math.random() * 16) }); }
    for (let i = 0; i < 5; i++) this.fx.ripple(c.x + (Math.random() - 0.5) * 6, c.z + (Math.random() - 0.5) * 6, 0.5, 4, 1.2);
    if (v.pos.distanceTo(this.me.pos) < 90) seaShot('splash', 0.6);
  }
  sunk() {
    this.over = true; this.lane.visible = this.spot.visible = false; for (const f of this.foes) f.lane.visible = false;
    this.hud.big('Tàu chìm!', 'Dân chài vớt cậu lên và kéo tàu về bến.', 4);
    this.after(3.4, () => this.o.onEnd({ how: 'sunk', hp: 0 }));
  }
  /** Bấm F ở bến: tàu tự lướt vào chỗ đậu, gần tới nơi thì máy quay hạ về sau lưng Kael. */
  dock() {
    if (this.over) return;
    const { me } = this, b = this.home, d = Math.hypot(b.x - me.pos.x, b.z - me.pos.z), berth = this.o.berth.h;
    // đậu xuôi hay ngược đều được: lấy chiều gần với mũi tàu lúc này nhất, nên không bao giờ phải quay quá một phần tư vòng
    this.turned = Math.abs(wrap(berth - me.h)) > Math.PI / 2;
    const turn = wrap(berth + (this.turned ? Math.PI : 0) - me.h), T = clamp(Math.max(d / 4.5, Math.abs(turn) / 0.3), 1.8, 5.5), v = me.vel.length(), run = Math.min(v * T, d * 1.2 + 2) / (v || 1);
    this.over = this.docking = true; this.lane.visible = this.spot.visible = false; this.near = null; this.hud.hide();
    this.from = { x: me.pos.x, z: me.pos.z, h: me.h, turn, T, vx: me.vel.x * run, vz: me.vel.z * run, t: 0 };
  }

  // ------------------------------------------------------------ mỗi khung hình
  /** Gọi sau khi máy quay của Chương 1 đã đặt xong. */
  update(dt, camera) {
    if (dt) {
      this.t += dt;
      for (const q of this.plans.filter((e) => e.at <= this.t)) { this.plans.splice(this.plans.indexOf(q), 1); q.f(); if (this.dead) return; }
      this.k = clamp(this.k + (this.docking ? (this.from.t > this.from.T - 1 ? -dt / 1.5 : 0) : dt / 1.9), 0, 1);
      if (this.docking) this.moor(dt); else this.sail(dt);
      for (const f of [...this.foes]) this.think(f, dt);
      this.bump(); this.fly(dt); this.mortar(dt); this.gather(dt);
      for (const f of [...this.foes]) if (f.sunk > 5.5) this.scrap(f);
      if ((this.look5 = (this.look5 ?? 0) - dt) < 0) { this.look5 = 0.4; this.patrol(); raise(this.me.pos.x, this.me.pos.z, 260, 1); }
      if ((this.look4 -= dt) < 0) { this.look4 = 4; if (this.k > 0.9 && !this.over) this.revenge(); }
      this.fx.update(dt, this.look, this.t, this.me); this.wind.update(dt, this.look, this.docking ? 0 : ease(this.k));
      if (!this.ch.hud.is_busy()) this.ch.host._update_clock(dt);      // ngoài khơi giờ vẫn trôi như trên bờ
    }
    shared.uCutR.value = 0.001;         // đang ở trên tàu thì không khoét lỗ nhìn xuyên quanh Kael
    this.water.show.value = ease(this.k);
    this.kael(dt);
    this.view(dt, camera);
    this.sight(camera);
    this.panel(dt);
    if (this.docking && this.k <= 0) this.o.onEnd({ how: 'home', hp: this.me.hp / this.stat.hp, turned: this.turned });
  }
  /** Chỗ con chuột đang chỉ trên mặt biển. Phải tính sau view(): trước đó máy quay còn ở chỗ của Chương 1, sát lưng Kael, nên ngắm sẽ lệch hẳn. */
  sight(camera) {
    if (pad.analog || !this.aimed) return;
    this.ray.setFromCamera(this.mouse, camera);
    if (this.ray.ray.intersectPlane(this.plane, this.point)) this.point.set(-this.point.x, 0, this.point.z);
  }
  /** Kael đứng sau bánh lái, tàu đi đâu người theo đó: đất, làng, trời đều dựng quanh chỗ này. */
  kael(dt = 0) {
    const me = this.me, p = this.ch.host._player, q = me.at(-me.L * 0.36, 0, me.H + (me.id === 'haiau' ? 0.5 : 1.1));
    p.position.x = -q.x; p.position.y = q.y - SEA + me.body.position.y; p.position.z = q.z;
    if (p.velocity) { p.velocity.x = p.velocity.y = p.velocity.z = 0; }
    this.o.deck?.(this, dt);
    if (this.spr) this.spr.visible = this.over && !this.docking ? false : true;
  }
  /** Thả trôi theo đà, vừa trôi vừa xoay mũi cho song song với bến, rồi áp mạn vào chỗ đậu. */
  moor(dt) {
    const { me, from: a, home: b } = this, k = clamp((a.t += dt) / a.T, 0, 1), k2 = k * k, k3 = k2 * k, on = 3 * k2 - 2 * k3, go = k3 - 2 * k2 + k, x = me.pos.x, z = me.pos.z, h = me.h;
    me.pos.set(a.x + (b.x - a.x) * on + a.vx * go, 0, a.z + (b.z - a.z) * on + a.vz * go); me.h = wrap(a.h + a.turn * ease(clamp(k / 0.8, 0, 1)));
    const n = Math.max(dt, 1e-4); me.vel.set((me.pos.x - x) / n, 0, (me.pos.z - z) / n); me.v = me.vel.x * Math.cos(me.h) + me.vel.z * Math.sin(me.h);
    me.tilt += ((wrap(me.h - h) / n) * 0.13 - me.tilt) * Math.min(1, dt * 3); me.pose(dt);
  }
  /** Trục x của biển ngược với x của bản đồ; side = 1: +x là bên phải màn hình, -1: là bên trái. */
  get side() { return -mirror.k; }
  /** Bánh lái và ga: D luôn bẻ sang mạn phải của tàu, W luôn chạy tới, dù mũi tàu đang quay đi đâu. */
  wheel() { const a = this.g.axis(), key = (v) => (pad.analog ? v : Math.sign(v)); return { helm: key(a.x) * this.side, gas: -key(a.z) }; }
  sail(dt) {
    const me = this.me, g = this.g, w = this.over || this.k < 0.35 ? { helm: 0, gas: 0 } : this.wheel();
    if (me.sunk !== undefined) { me.sunk += dt; me.move(dt); return; }
    me.helm = w.helm; me.gas = w.gas;
    // Shift: bung hết buồm lao tới DASH.secs giây, xong phải chờ hồi; Halvard giữ dây thì hồi nhanh hơn
    const key = g.down('ShiftLeft', 'ShiftRight');
    if (key && !this.held && !this.dash && !this.rest && w.gas >= 0 && this.k > 0.9 && !this.over) { this.dash = DASH.secs; this.surge(); }
    this.held = key;
    if (this.dash) { if (w.gas < 0) this.dash = 0; else { me.gas = 1; this.dash = Math.max(0, this.dash - dt); } if (!this.dash) this.rest = this.restful; } else this.rest = Math.max(0, this.rest - dt);
    me.air = this.wind.on(me.h);
    const hit = me.move(dt, this.dash ? DASH.k : 1), port = me.pos.distanceTo(this.home) < HARBOUR_SAFE;
    if (hit > 4 && this.t > (this.graze ?? 0)) { this.graze = this.t + 1.2; if (!port) this.hurt(me, hit * 1.2, me.at(me.L * 0.4, 0, 2)); seaShot('hit', 0.6); for (let i = 0; i < 3; i++) { const p = me.at(me.L * 0.4, 0, 1); this.fx.chip(p.x, p.y, p.z); } }
    if (hit < 0 && this.t > (this.edge ?? 0)) { this.edge = this.t + 8; this.hud.big('Ngoài kia là sương mù', 'Quay lại thôi, chưa có hải đồ cho vùng đó.'); }
    // thợ vá tàu bít lỗ thủng khi đã yên tiếng pháo; thủng to hơn bảy phần thì phải về xưởng
    if (this.crewed.mend && !this.over && this.t - (this.struck ?? -99) > 7 && me.hp < me.max * 0.7) me.hp = Math.min(me.max * 0.7, me.hp + me.max * this.crewed.mend * dt);
    if (this.over) return;
    // ngắm: chuột chỉ đâu bắn đó, gần tàu cướp nào thì đón đầu tàu ấy; không dùng chuột thì tự ngắm tàu gần nhất
    me.wait = Math.max(0, me.wait - dt);
    let best = null, score = 1e9;
    if (pad.analog) { this.aimed = !!pad.aim; if (pad.aim) this.point.set(me.pos.x + pad.aim.x * this.side * 60, 0, me.pos.z + pad.aim.z * 60); }
    for (const f of this.foes) { if (f.sunk !== undefined) continue; const d = f.pos.distanceTo(me.pos); if (d > 78) continue; const s = this.aimed ? f.pos.distanceTo(this.point) : d; if (this.aimed && s > f.L * 0.75 + 5) continue; if (s < score) { score = s; best = f; } }
    const to = this.aimed ? this.point.clone() : this.point0.copy(best ? best.pos : me.at(40, 0)).clone();
    if (best) { const T = me.pos.distanceTo(best.pos) / BALL; to.copy(best.pos).addScaledVector(best.vel, T); }
    const a = Math.atan2(to.z - me.pos.z, to.x - me.pos.x), dist = Math.min(70, Math.max(9, Math.hypot(to.z - me.pos.z, to.x - me.pos.x))), wide = this.broad(me, a).w + 1.6;
    // trong vịnh toàn nhà và thuyền dân: cất pháo
    this.lane.visible = !port && this.k > 0.9;
    this.setLane(this.lane, me.pos, a, dist + 5, wide, me.wait > 0 ? 1 - me.wait / this.stat.reload : 1.1);
    this.spot.visible = this.lane.visible; this.setSpot(me.pos.x + Math.cos(a) * dist, me.pos.z + Math.sin(a) * dist, a, wide, me.wait > 0 ? 0.35 : 0.85);
    if (this.lane.visible && me.wait <= 0 && (g.mouse.left || g.down('Space'))) { me.wait = this.stat.reload; this.volley(me, a, dist, false); }
  }
  get restful() { return DASH.rest * (this.crewed.helm ? 0.75 : 1); }
  /** Nước bắn hai bên mũi lúc tàu lao tới. */
  surge() {
    seaShot('splash', 0.7); this.ch.host._play_sfx('hiss', -12, 0.6);
    for (let i = 0; i < 12; i++) this.after(i * 0.09, () => { const { me } = this, s = i % 2 ? 1 : -1, p = me.at(me.L * 0.44, s * me.W * 0.3, 0.6), n = me.h + s * 1.9; this.fx.puff('white', p.x, p.y, p.z, { life: 0.7, s0: 0.8, s1: 2.6, a: 0.75, v: [Math.cos(n) * 5, 2.4, Math.sin(n) * 5] }); });
  }
  think(f, dt) {
    f.air = this.wind.on(f.h);
    if (f.sunk !== undefined) { f.sunk += dt; f.move(dt); if (Math.random() < dt * 5) { const p = f.at((Math.random() - 0.5) * f.L, 0); this.fx.ripple(p.x, p.z, 0.5, 3.5, 1); } return; }
    if (this.truce) { f.gas = 0; f.move(dt); return; }
    const k = f.k, me = this.me, b = f.band, dm = f.pos.distanceTo(me.pos);
    if (dm > 210 && !f.mad) { f.v = 0; return; }        // ở xa quá thì đứng yên cho nhẹ
    const dx = me.pos.x - f.pos.x, dz = me.pos.z - f.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dz, dx);
    // thấy Kael thì đuổi; bị bỏ xa, đi quá xa chỗ của mình hay Kael đã vào vịnh thì quay về
    f.calm -= dt;
    const safe = me.pos.distanceTo(this.home) < HARBOUR_SAFE, away = b ? Math.hypot(b.x - f.pos.x, b.z - f.pos.z) : 0;
    if (!f.mad && f.calm < 0 && !this.over && !safe && dm < (k.boss ? 74 : 60)) { this.rouse(f); if (this.t > (this.cry ?? 0)) { this.cry = this.t + 20; this.hud.big(k.boss ? k.name : 'Cướp biển!', '', 1.6); } }
    if (f.mad && (this.over || safe || d > 135 || (away > 230 && d > 50))) { f.mad = false; f.calm = 5; f.lane.visible = false; f.aim = null; }
    let want = to; f.gas = 1;
    if (!f.mad) {
      if (!f.goal || (f.stroll -= dt) < 0 || Math.hypot(f.goal.x - f.pos.x, f.goal.z - f.pos.z) < 9) { f.goal = (b && this.open(b.x, b.z, 0, 42)) || { x: f.pos.x + 20, z: f.pos.z }; f.stroll = 16 + Math.random() * 10; }
      want = Math.atan2(f.goal.z - f.pos.z, f.goal.x - f.pos.x); f.gas = away > 60 ? 0.9 : 0.42;
    // xa thì áp lại, gần thì chạy vòng quanh để chĩa mạn, quá gần thì tách ra
    } else if (d < k.keep * 1.45) { const lean = clamp((k.keep - d) / k.keep, -0.55, 1); want = to + f.turnTo * (Math.PI / 2 + lean * 1.1); f.gas = 0.72; }
    if ((f.think = (f.think ?? 0) - dt) <= 0) { f.think = 6 + Math.random() * 7; if (Math.random() < 0.35) f.turnTo *= -1; }
    let vx = Math.cos(want), vz = Math.sin(want);
    for (const [r, s] of [[13, 0], [24, 0], [16, 9], [16, -9]]) { const p = f.at(r, s), q = shoreAt(p.x, p.z); if (q < 9) { const o = seaward(p.x, p.z), w = (9 - q) * 0.32; vx += o.x * w; vz += o.y * w; } }
    for (const o of [...this.foes, me]) { if (!o || o === f || o.sunk !== undefined) continue; const e = f.pos.distanceTo(o.pos), m = (f.L + o.L) * 0.55; if (e < m) { vx += ((f.pos.x - o.pos.x) / e) * (1 - e / m) * 2.4; vz += ((f.pos.z - o.pos.z) / e) * (1 - e / m) * 2.4; } }
    f.want = Math.atan2(vz, vx);
    f.move(dt);
    f.wait -= dt; f.bomb -= dt;
    if (!f.mad) return;
    if (k.call && !f.called && f.hp < f.max * 0.55) { f.called = true; for (const id of k.call) { const q = this.spawn(id, f.pos.x, f.pos.z, 55, 90, b); if (q) q.mad = true; } this.hud.big('Chúng gọi thêm tàu!', '', 2); }
    if (k.mortar && f.bomb <= 0 && d < 74) { f.bomb = k.reload + (k.boss ? 3 : 0) + Math.random(); const n = k.boss ? k.mortar + 1 : 1; for (let i = 0; i < n; i++) { const r = i ? 9 : 2.5, t = Math.random() * 6.28; this.bombs.push({ x: me.pos.x + me.vel.x * 1.3 + Math.cos(t) * r, z: me.pos.z + me.vel.z * 1.3 + Math.sin(t) * r, t: 0, T: 1.9 + i * 0.22, dmg: (k.boss ? 24 : k.dmg) * (this.crewed.pirates ?? 1), from: f.at(0, 0, 3), own: f }); } }
    if (!k.guns) return;
    // báo trước: làn đỏ hiện nửa giây rồi mới khai hoả
    if (f.aim) {
      f.aim.t -= dt;
      this.setLane(f.lane, f.pos, f.aim.a, f.aim.d + 4, f.aim.w + 1, 1.1 - f.aim.t / 0.6, 0.8 + 0.2 * Math.sin(f.aim.t * 26)); f.lane.visible = true;
      if (f.aim.t <= 0) { this.volley(f, f.aim.a, f.aim.d, true); f.aim = null; f.lane.visible = false; f.wait = k.reload * (0.9 + Math.random() * 0.35); }
    } else if (f.wait <= 0 && d < k.range && Math.abs(Math.sin(wrap(to - f.h))) > (k.guns === 1 ? 0.1 : 0.55)) {
      const T = d / BALL + 0.6, miss = 2.5 + Math.random() * 3.5, x = me.pos.x + me.vel.x * T * 0.8 + (Math.random() - 0.5) * miss * 2, z = me.pos.z + me.vel.z * T * 0.8 + (Math.random() - 0.5) * miss * 2, a = Math.atan2(z - f.pos.z, x - f.pos.x);
      f.aim = { a, d: Math.hypot(x - f.pos.x, z - f.pos.z), w: this.broad(f, a).w, t: 0.6 };
    }
  }
  /** Hai thân tàu chạm nhau thì đẩy ra; húc mạnh thì cả hai cùng vỡ ván. */
  bump() {
    const all = [this.me, ...this.foes].filter((v) => v.sunk === undefined);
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
      if (b.wait > 0) { if ((b.wait -= dt) > 0) continue; b.m.visible = true; b.tail = this.fx.trail(b.foe); b.tail.add(b.p); const a = Math.atan2(b.v.z, b.v.x); this.fx.muzzle(b.p.x, b.p.y, b.p.z, a, 0.9); seaShot('gun', this.loud(b.p) * 0.9); }
      // chia nhỏ bước để đạn không xuyên qua tàu nhỏ
      let gone = false;
      for (let n = 0; n < 3 && !gone; n++) {
        const h = dt / 3; b.v.y -= GRAV * h; b.p.addScaledVector(b.v, h);
        if (b.p.y < 4.4) for (const v of b.foe ? [this.me] : this.foes) if (v !== b.own && v.sunk === undefined && b.p.y < v.H + 1.2 && v.inside(b.p.x, b.p.z)) { this.fx.blast(b.p.x, Math.max(1.2, b.p.y), b.p.z, v.sum?.t < 0.4 ? 0.9 : 1.75); seaShot('hit', this.loud(b.p)); this.hurt(v, b.dmg, this.point0.set(b.p.x, 4, b.p.z)); gone = true; break; }
        if (!gone && b.p.y < 0.1) { gone = true; if (shoreAt(b.p.x, b.p.z) > 0) { this.fx.splash(b.p.x, b.p.z); seaShot('splash', this.loud(b.p) * 0.5); } else this.fx.puff('dark', b.p.x, 1, b.p.z, { s1: 2.4, life: 0.6 }); }
        if (!gone && b.p.y < 4 && shoreAt(b.p.x, b.p.z) < -2) { gone = true; this.fx.puff('white', b.p.x, b.p.y, b.p.z, { s1: 3, life: 0.6 }); }
      }
      b.tail.add(b.p);
      if (gone) { b.tail.end(); b.m.removeFromParent(); this.balls.splice(i, 1); } else b.m.position.copy(b.p);
    }
  }
  /** Đạn cối: vòng đỏ hiện trên mặt nước chỗ đạn sắp rơi. */
  mortar(dt) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      if (!b.m) { b.m = new THREE.Mesh(this.fx.ballGeo, this.fx.hotMat); b.m.scale.setScalar(1.9); this.scene.add(b.m); b.tail = this.fx.trail(true); this.fx.ripple(b.x, b.z, 7, 5.5, b.T, 0xff1e08, true); this.fx.muzzle(b.from.x, 4, b.from.z, 0, 1.2); seaShot('gun', this.loud(b.from)); }
      b.t += dt; const k = Math.min(1, b.t / b.T);
      b.m.position.set(b.from.x + (b.x - b.from.x) * k, 3 + Math.sin(k * Math.PI) * 24, b.from.z + (b.z - b.from.z) * k); b.tail.add(b.m.position);
      if (k < 1) continue;
      this.fx.splash(b.x, b.z, 2.1); this.fx.blast(b.x, 1, b.z, 1.4); seaShot('hit', this.loud(b.m.position)); b.tail.end(); b.m.removeFromParent(); this.bombs.splice(i, 1);
      if (this.me.inside(b.x, b.z, 4)) this.hurt(this.me, b.dmg, this.me.at(0, 0, 4));
    }
  }
  // ------------------------------------------------------------ nhặt đồ, cập bến
  /** Đồ trôi nhấp nhô; món gần tàu nhất hay bến thì hiện nhãn F. */
  gather() {
    const me = this.me; let best = 1e9; this.near = null;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const l = this.loot[i], p = l.m.position, age = this.t - l.t, up = 1 - (1 - Math.min(1, age / 0.9)) ** 3, end = l.keep ? 1e9 : 260;
      p.y = -2.4 * (1 - up) + Math.sin(this.t * 1.5 + l.p) * 0.16 - Math.max(0, age - end) * 0.6; l.m.rotation.z = Math.sin(this.t + l.p) * 0.09;
      if (age > end + 4) { l.m.removeFromParent(); this.loot.splice(i, 1); continue; }
      const d = p.distanceTo(me.pos); l.m.visible = d < 110;
      if (l.kind === 'chest' && d < 110 && this.t > (l.wink ?? 0)) { l.wink = this.t + 1.1 + Math.random(); this.fx.puff('star', p.x + (Math.random() - 0.5) * 1.6, 1.8 + Math.random(), p.z, { s0: 0.4, s1: 1.7, life: 0.35, v: [0, 1, 0] }); }
      if (!this.over && up > 0.9 && d < best && this.reach(p)) { best = d; this.near = { x: p.x, y: 2.6, z: p.z, text: l.kind === 'chest' ? 'Mở rương báu' : l.kind === 'wreck' ? 'Vớt mảnh xác tàu' : 'Vớt thùng hàng', act: () => this.collect() }; }
    }
    if (!this.near && !this.over && this.k > 0.9 && me.pos.distanceTo(this.home) < 17) this.near = { x: this.home.x - 4, y: 4.6, z: this.home.z + 6, text: 'Cập bến, xuống tàu', act: () => this.dock() };
  }
  reach(p) { return this.me.inside(p.x, p.z, this.crewed.sight ? 9.5 : 6.5); }
  /** Một lần bấm F gom hết những gì trong tầm với. */
  collect() {
    const got = { gold: 0, fix: 0, items: {}, parts: {}, tell: [] }, me = this.me;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const l = this.loot[i]; if (!this.reach(l.m.position) || this.t - l.t < 0.8) continue;
      if (l.tell) got.tell.push(l.tell); got.gold += l.gold ?? 0; got.fix += l.fix ?? 0; for (const k in l.items) got.items[k] = (got.items[k] ?? 0) + l.items[k]; for (const k in l.parts) got.parts[k] = (got.parts[k] ?? 0) + l.parts[k];
      this.fx.splash(l.m.position.x, l.m.position.z, 0.8); l.m.removeFromParent(); this.loot.splice(i, 1);
    }
    const lines = [];
    if (got.gold) lines.push([`+${got.gold} vàng`, '']);
    for (const k in got.items) lines.push([`+${got.items[k]} ${ITEMS[k].name}`, 'item']);
    for (const k in got.parts) lines.push([`+${got.parts[k]} ${PARTS[k].name}`, PARTS[k].rare ? 'rare' : 'part']);
    if (got.fix) { const n = Math.min(me.max - me.hp, Math.ceil(me.max * got.fix)); if (n >= 1) { me.hp += n; lines.push([`+${Math.round(n)} vỏ tàu`, 'heal']); } else { got.gold += 6; if (lines[0]?.[1] === '') lines[0][0] = `+${got.gold} vàng`; else lines.unshift(['+6 vàng', '']); } }
    lines.forEach(([t, c], i) => { const p = me.at(0, 0, 7); p.z += i * 3; this.hud.num(t, p, c, 1.5, 2.2); });
    seaShot('splash', 0.35); this.ch.host._play_sfx('clang', -12, 1.7);
    this.o.onEarn(got.gold, got.items, got.parts);
    const gem = Object.keys(got.parts).find((k) => PARTS[k].rare); if (gem) this.hud.big(PARTS[gem].name, 'Linh kiện hiếm! Mang về cho Torvin lắp vào tàu.', 4);
    for (const f of got.tell) f(this.hud);
  }

  // ------------------------------------------------------------ máy quay, bảng
  view(dt, camera) {
    const { me, cam: c } = this;
    this.lead.lerp(this.point0.set(me.vel.x * 0.7, 0, me.vel.z * 0.7), Math.min(1, dt * 1.2));
    this.look.copy(me.pos).add(this.lead);
    this.shake = Math.max(0, (this.shake ?? 0) - dt * 2.2);
    // gần bến thì máy thấp cho dễ lựa lối, ra khơi mới lên cao
    const s = this.shake * 0.6, wide = Math.max(1, 1.25 * (1.6 / camera.aspect) ** 0.5), far = wide * (0.62 + 0.38 * THREE.MathUtils.smoothstep(me.pos.distanceTo(this.home), 26, 120)), k = ease(this.k);
    this.high = this.high === undefined ? far : this.high + (far - this.high) * Math.min(1, dt * 1.4);
    const y = this.look; c.v.set(-y.x, -SEA, y.z);
    c.p.set(EYE[0], EYE[1], EYE[2]).multiplyScalar(this.high).add(c.v); c.p.x += (Math.random() - 0.5) * s; c.p.y += (Math.random() - 0.5) * s;
    c.q.setFromRotationMatrix(c.m.lookAt(c.p, c.v, camera.up));
    camera.position.lerp(c.p, k); camera.quaternion.slerp(c.q, k);
    this.fov ??= camera.fov; camera.fov = this.fov + (FOV - this.fov) * k; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    for (const f of this.foes) f.mesh.visible = f.wake.mesh.visible = f.pos.distanceTo(y) < 115;
  }
  /** Nắng, sương, độ nhoè của Chương 1 tính cho máy quay sát đất; ở trên cao phải nới ra. */
  shade(sun, fog, u) {
    const k = ease(this.k), m = (v, to) => v + (to - v) * k, p = sun.target.position, R = 30 + 48 * k, c = sun.shadow.camera;
    p.set(-this.look.x, -SEA, this.look.z).lerp(this.point0.copy(this.ch.pos), 1 - k); sun.position.copy(p).addScaledVector(sun.userData.dir, -50 - 60 * k);
    if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.far = 100 + 130 * k; c.updateProjectionMatrix(); }
    sun.shadow.normalBias = 0.02 + 0.05 * k;
    fog.density = m(fog.density, fog.density * 0.12);
    u.forest_depth.value = m(u.forest_depth.value, 0); u.dof_strength.value = m(u.dof_strength.value, 0.2); u.mote_intensity.value = m(u.mote_intensity.value, 0);
  }
  /** Đèn lồng trên tàu khi trời tối: [cách Kael, vị trí, màu, độ sáng, tầm], cho chapter1.js. day: 0 đêm … 1 ngày. */
  lamps(day) {
    const e = (1 - day) * ease(this.k); if (e < 0.05) return [];
    return [this.me, ...this.foes.filter((f) => f.mesh.visible && f.sunk === undefined)].map((v, i) => { v.lamp ??= new THREE.Vector3(); this.world(v.at(-v.L * 0.1, 0, v.H + 4.5), v.lamp); return [i ? -1e4 + v.pos.distanceTo(this.me.pos) : -1e6, v.lamp, i ? [1, 0.45, 0.28] : [1, 0.74, 0.42], (i ? 2.4 : 3.4) * e, v.L * 0.9 + 6, 1]; });
  }
  /** Điểm trên biển → điểm của bản đồ. */
  world(p, o) { return o.set(-p.x, p.y - SEA, p.z); }
  panel(dt) {
    const h = this.hud, me = this.me, list = [], up = this.foes.filter((f) => f.sunk === undefined);
    if (this.docking || tree.paused || this.k < 0.6) { h.el.style.display = h.pan.style.display = 'none'; return; }
    h.el.style.display = h.pan.style.display = '';
    h.hull(this.stat.name, me.hp, me.max, 1 - me.wait / this.stat.reload);
    for (const f of up) if (f.mesh.visible) list.push({ key: f, p: f.at(0, 0, f.L * 0.72), f: f.k.boss ? null : f.hp / f.max, cls: '', way: f.mad });
    if (this.crewed.sight) for (const l of this.loot) if (l.kind === 'chest' && l.m.position.distanceTo(me.pos) < 150) list.push({ key: l, p: l.m.position, f: null, cls: 'loot', way: true });
    if (me.pos.distanceTo(this.home) > 60) list.push({ key: 'bến', p: this.home, f: null, cls: 'port', way: true });
    h.track(this.over ? [] : list, this.ch.camera);
    h.sails(this.dash ? this.dash / DASH.secs : 1 - this.rest / this.restful, !!this.dash, this.wind, me, this.side);
    h.boss(up.find((f) => f.k.boss && f.mad) ?? null);
    h.update(dt, this.ch.camera);
    h.chart(dt);
  }

  shore = shoreAt; sea = seaward;      // cho kịch bản chạy thử
  dispose() {
    this.dead = true;
    removeEventListener('mousemove', this.onMove);
    const g = this.g, c = this.ch.sun.shadow.camera;
    g.renderer.domElement.style.cursor = '';
    c.left = c.bottom = -30; c.right = c.top = 30; c.far = 100; c.updateProjectionMatrix(); this.ch.sun.shadow.normalBias = 0.02;
    this.ch.camera.fov = this.fov ?? this.ch.camera.fov; this.ch.camera.updateProjectionMatrix();
    if (this.spr) this.spr.visible = true;
    this.hud.free(); this.field.dispose();
    isles().removeFromParent();
    // hình tàu, đồ trôi dùng chung với chỗ khác bị dọn ở đây thì lần vẽ sau tự nạp lại lên card
    for (const q of this.fx.spare) q.m.geometry.dispose();
    this.scene.traverse((o) => o.geometry?.dispose()); this.scene.removeFromParent();
    g.resize();
  }
}
