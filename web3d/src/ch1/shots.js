// Đồ bay của quái: tên, lao, rìu, cầu phép, nọc (bay thẳng), sóng đá (chạy trên mặt đất), bom, đá, bào tử (ném vòng cung), rễ và gai băng (mọc dưới chân), mây độc, cùng các dấu báo trước trên mặt đất.
// Kael lướt qua thì trượt, giơ đỡ thì nhẹ đòn, đỡ đúng nhịp thì đồ bay thẳng dội lại kẻ bắn. Cây, tường, nhà, đồi đều chắn được.
import * as THREE from 'three';
import { tex } from '../materials.js';
import { Color, Vector3 } from './gd.js';

/**
 * Mỗi loại: ô trong assets/env/shots.png (64 px, mũi quay sang phải), stick: trúng tường, rơi xuống đất thì cắm lại; spin: quay tròn (vòng/giây); glow: tự sáng [màu]; two: có hai dáng thay nhau; low: chạy sát mặt đất, đứng thẳng, không đỡ dội lại được.
 */
const KINDS = {
  tên: { cell: 0, stick: true }, lao: { cell: 1, stick: true }, rìu: { cell: 2, spin: 3.2 }, bom: { cell: 3, spin: 0.7 }, đá: { cell: 4, spin: 0.9 },
  phép: { cell: 5, two: true, glow: [0.55, 1, 0.45] }, nọc: { cell: 7, two: true }, sóng: { cell: 10, two: true, low: true },
  lửa: { cell: 12, two: true, glow: [1, 0.6, 0.3] }, hồn: { cell: 14, two: true, glow: [0.8, 0.5, 1] }, lông: { cell: 16, stick: true }, 'bào tử': { cell: 17, spin: 0.8 }, rễ: { cell: 18 }, băng: { cell: 19 },
};
export const SHOT_IMG = 'env/shots.png';
const CELLS = 22, WEB = 9, CLOUD = 20, FOOT = 14, PX = 64, HIT = 0.5, WALL = 0.12, STICK = 1.6, STEP = 0.24, LOW = 0.5, UP = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(), WALL);

const paint = (w, h, f) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; f(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
};
/** Vòng báo trên đất: viền đậm, trong nhạt, điểm ảnh to như hình nhân vật. */
const ringTex = (fill) => paint(64, 64, (g) => {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const d = Math.hypot(x - 31.5, y - 31.5), a = d > 31.5 ? 0 : fill ? 0.24 : d > 29.4 ? 0.9 : d > 28 ? 0.35 : 0.08;
    if (a) { g.fillStyle = `rgba(${fill ? 200 : 214},${fill ? 34 : 30},${fill ? 22 : 24},${a})`; g.fillRect(x, y, 1, 1); }
  }
});
/** Xoay hướng d (x, y) đi a rad. */
const turn = (d, a) => (a ? { x: d.x * Math.cos(a) - d.y * Math.sin(a), y: d.x * Math.sin(a) + d.y * Math.cos(a) } : d);
const flat = (map, o) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o }));
  m.renderOrder = 3;
  return m;
};

export class Shots {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.list = []; this.spots = []; this.clouds = []; this.queue = []; this.minions = []; this.venom = 0; this.warns = new Map(); this.t = 0;
    this.root = new THREE.Group(); this.root.name = 'đồ bay'; ch.scene.add(this.root);
    this.ring = ringTex(false); this.disc = ringTex(true);
    this.dash = paint(8, 3, (g) => { g.fillStyle = '#d6261a'; g.fillRect(0, 0, 5, 3); }); this.dash.wrapS = THREE.RepeatWrapping;
    this.geo = new THREE.PlaneGeometry(1, 1);
    ch.host.shots = this;
  }
  get ph() { return this.ch.physics; }

  // ------------------------------------------------------------ dấu báo trước: quái gọi mỗi khung hình, thôi gọi thì tự ẩn
  mark(owner, kind, make) {
    let w = this.warns.get(owner);
    if (w?.kind !== kind) { if (w) this.wipe(w); this.warns.set(owner, w = { kind, parts: make() }); for (const p of w.parts) this.root.add(p); }
    w.seen = this.t;
    return w.parts;
  }
  wipe(w) { for (const p of w.parts) { p.removeFromParent(); p.geometry.dispose(); p.material.dispose(); } }
  /** Vệt ngắm từ chân kẻ bắn; k: đã ngắm được mấy phần (0..1). */
  aim(owner, dir, len, k, { n = 1, fan = 0, wide = 0 } = {}) {
    const lines = fan ? n : 1, parts = this.mark(owner, 'ngắm', () => Array.from({ length: lines }, () => { const map = this.dash.clone(); map.needsUpdate = true; return flat(map); }));
    parts.forEach((m, i) => this.line(m, owner.global_position, turn(dir, (i - (lines - 1) / 2) * fan), len, k, wide));
  }
  line(m, p, dir, len, k, wide) {
    const ex = p.x + dir.x * len, ez = p.z + dir.y * len, y1 = this.ph.groundAt(ex, ez, p.y, 1.5) ?? p.y, L = Math.hypot(len, y1 - p.y);
    m.position.set((p.x + ex) / 2, (p.y + y1) / 2 + 0.09, (p.z + ez) / 2);
    X.set(dir.x * len, y1 - p.y, dir.y * len).normalize(); Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X);
    m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); m.scale.set(L, 1, (k > 0.7 ? 0.15 : 0.08) + wide);
    m.material.map.repeat.x = L / 0.55; m.material.map.offset.x = -this.t * 1.6; m.material.opacity = (0.25 + 0.6 * k) * (wide ? 0.7 : 1);
  }
  /** Vòng báo chỗ sắp trúng đòn; k: 0..1 thì lấp đầy dần. */
  warn(owner, at, r, k) {
    const [a, b] = this.mark(owner, 'vòng', () => [flat(this.ring), flat(this.disc)]), y = (this.ph.groundAt(at.x, at.z, at.y ?? 0, 1.2) ?? at.y ?? 0) + 0.07;
    a.position.set(at.x, y, at.z); b.position.set(at.x, y + 0.01, at.z); a.scale.setScalar(2 * r); b.scale.setScalar(2 * r * Math.max(0.02, k));
  }

  // ------------------------------------------------------------ bắn, ném
  mesh(kind, px) {
    const k = KINDS[kind], map = tex(SHOT_IMG).clone(); map.repeat.x = 1 / CELLS; map.offset.x = k.cell / CELLS; map.needsUpdate = true;
    const m = new THREE.Mesh(this.geo, new (k.glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map, alphaTest: 0.5, side: THREE.DoubleSide, transparent: true, ...(k.glow ? { toneMapped: false } : {}) }));
    m.scale.setScalar(PX * px); m.castShadow = !k.glow; this.root.add(m);
    return m;
  }
  /** Bắn theo dir (Vector2) từ người owner; hit: xem map/mobs.js. n viên: có fan thì xoè một lượt, có gap thì nối đuôi nhau. */
  fire(owner, hit, dir) {
    const n = hit.n ?? 1;
    for (let i = 0; i < n; i++) if (i && hit.gap) this.queue.push({ t: i * hit.gap, owner, hit }); else this.shoot(owner, hit, turn(dir, (i - (n - 1) / 2) * (hit.fan ?? 0)));
  }
  shoot(owner, hit, dir) {
    const p = owner.global_position, me = this.h._player.position, h = 0.62 * owner.tall * 0.72, far = Math.max(2, Math.hypot(me.x - p.x, me.z - p.z));
    const v = new THREE.Vector3(dir.x * hit.pace, THREE.MathUtils.clamp((me.y + 0.7 - (p.y + h)) / far, -0.6, 0.6) * hit.pace, dir.y * hit.pace);
    if (KINDS[hit.shot].low) { v.y = 0; this.quake(p, 0.7); }
    this.list.push({ kind: hit.shot, k: KINDS[hit.shot], hit, owner, m: this.mesh(hit.shot, owner.px), p: new THREE.Vector3(p.x + dir.x * 0.55, p.y + (KINDS[hit.shot].low ? LOW : h), p.z + dir.y * 0.55), v, gone: 0, max: hit.range + (hit.back ? 1.5 : 7), t: 0 });
  }
  /** Ném vòng cung tới to {x, y, z}, bay hết T giây. */
  lob(owner, hit, to, T) {
    const p = owner.global_position;
    this.list.push({ kind: hit.shot, k: KINDS[hit.shot], hit, owner, m: this.mesh(hit.shot, owner.px), p: new THREE.Vector3(), a: new THREE.Vector3(p.x, p.y + owner.tall * 0.95, p.z), b: new THREE.Vector3(to.x, to.y, to.z), T, t: 0 });
  }
  /** Rễ cây, gai băng: vòng báo hiện dưới chân Kael rồi mới trồi lên; n vòng nối nhau đuổi theo. */
  grow(owner, hit) { for (let i = 0; i < (hit.n ?? 1); i++) this.spots.push({ owner, hit, t: -i * (hit.gap ?? 0), T: hit.wait ?? 0.8, at: null, ms: null }); }
  spike(s, dt) {
    const me = this.h._player.position, { hit } = s;
    if ((s.t += dt) < 0) return;
    s.at ??= { x: me.x, y: me.y, z: me.z };
    if (s.t < s.T) { this.warn(s, s.at, hit.r, s.t / s.T); return; }
    if (!s.ms) {
      const n = hit.r > 1.5 ? 6 : 4;
      s.ms = Array.from({ length: n }, (_, i) => { const m = this.mesh(hit.shot, 0.034), a = i * 2.4 + s.at.x, d = i ? hit.r * 0.68 : 0, x = s.at.x + Math.cos(a) * d, z = s.at.z + Math.sin(a) * d; m.userData = { x, z, y: this.ph.groundAt(x, z, s.at.y, 1.2) ?? s.at.y, k: i ? 0.8 : 1.15 }; return m; });
      this.quake(s.at, 1);
      if (Math.hypot(me.x - s.at.x, me.z - s.at.z) < hit.r + 0.15 && Math.abs(me.y - s.at.y) < 1.8) s.owner._afflict(s.owner._hit_player(false));
    }
    const q = s.t - s.T, up = Math.min(1, q / 0.1) * Math.min(1, Math.max(0, (0.95 - q) / 0.25));
    for (const m of s.ms) { const u = m.userData, h = PX * 0.034 * u.k; this.stand(m, u.x, u.y + FOOT * 0.034 * u.k * up, u.z); m.scale.set(h, Math.max(0.01, h * up), 1); }
    if (q > 0.95) { s.dead = true; s.ms.forEach((m) => this.drop(m)); }
  }
  /** Mây độc nằm lại chỗ bào tử vỡ: đứng trong đó thì cứ hơn nửa giây lại mất máu. */
  fog(c, dt) {
    const me = this.h._player.position, k = Math.min(1, c.t * 3, (c.life - c.t) * 1.5);
    c.t += dt; c.bite -= dt;
    c.ms ??= Array.from({ length: 7 }, (_, i) => { const m = this.mesh('bào tử', 0.035); m.material.alphaTest = 0.1; m.material.depthWrite = false; m.castShadow = false; m.userData.i = i; return m; });
    for (const m of c.ms) { const { i } = m.userData, a = i * 2.4 + c.t * 0.25, d = i ? c.r * (0.35 + 0.1 * (i % 4)) : 0; m.material.map.offset.x = (CLOUD + ((i + Math.floor(c.t * 2)) % 2)) / CELLS; this.stand(m, c.x + Math.cos(a) * d, c.y + 0.5 + 0.12 * Math.sin(c.t * 1.7 + i), c.z + Math.sin(a) * d); m.scale.setScalar(PX * 0.045 * (0.6 + 0.4 * k) * (1 + (i % 3) * 0.12)); m.material.opacity = 0.55 * k; }
    this.warn(c, c, c.r, 0);
    if (c.bite <= 0 && Math.hypot(me.x - c.x, me.z - c.z) < c.r && Math.abs(me.y - c.y) < 1.8) { c.bite = 0.65; c.owner._hit_player(false, 0.35); }
    if (c.t > c.life) { c.dead = true; c.ms.forEach((m) => this.drop(m)); }
  }
  /** Đòn làm chậm chân (slow giây) và trúng độc (poison giây). */
  afflict(hit, k) {
    if (hit.slow) { this.h._p_slow_t = Math.max(this.h._p_slow_t ?? 0, hit.slow * k); this.sticky = hit.shot === 'nọc'; }
    if (hit.poison) { this.venom = Math.max(this.venom, hit.poison * k); this.sting ??= 1; }
  }
  bleed(dt) {
    if (this.venom <= 0) return;
    this.venom -= dt;
    if ((this.sting -= dt) > 0) return;
    this.sting = 1;
    const h = this.h, p = h._player.position;
    h._p_hp = Math.max(1, h._p_hp - 3 * h._side_damage_mult());
    h._spawn_hit_burst_3d(new Vector3(p.x, p.y + 1, p.z), new Color(0.6, 1.3, 0.4, 1), 1.3, new Color(0.5, 0.9, 0.3), 5);
  }
  /** Quái do thầy gọi hồn gọi lên: đứng theo mặt đất, chết hẳn hoặc mất chủ thì dọn. */
  herd() {
    const list = this.h._side._enemies;
    this.minions = this.minions.filter(({ node: n, row }) => {
      const lord = n.master, gone = !list.some((e) => e.node === lord), g = n.global_position;
      if (gone || n.dead) { const i = list.indexOf(row); if (i >= 0) list.splice(i, 1); n.queue_free(); return false; }
      if ((lord.dead || lord._dying > 0) && n._dying <= 0) { n._dying = 0.5; n._bar.root.visible = false; }
      row.zone = this.h._cur_zone;
      const y = this.ph.groundAt(g.x, g.z, g.y, 1.2); if (y !== null) n.position.y += y - g.y;
      return true;
    });
  }
  drop(m) { m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); }
  /** Đặt hình đứng thẳng ở (x, y, z), mặt xoay về máy quay. */
  stand(m, x, y, z) { m.position.set(x, y, z); Z.subVectors(this.ch.camera.position, m.position).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
  /** Vật cứng nào chắn ở điểm p không. */
  hard(p) {
    const f = this.ph; BALL.center.copy(p); BALL.radius = WALL;
    return f.solidAt(BALL, 0) || f.hitsBox(BALL.center, WALL) || !!f.map?.touches(BALL) || !!f.towns?.blocked(p.x, p.z, p.y - 0.75);
  }
  /** Từ a tới b (ngang ngực) có thoáng không. */
  clear(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP);
    for (let i = 1; i < n; i++) { Z.set(a.x + ((b.x - a.x) * i) / n, a.y + 0.8 + ((b.y - a.y) * i) / n, a.z + ((b.z - a.z) * i) / n); if (this.hard(Z) || (i % 4 === 0 && (this.ph.groundAt(Z.x, Z.z, Z.y, 1.2) ?? -9) > Z.y)) return false; }
    return true;
  }

  tick(dt) {
    this.t += dt;
    for (const [o, w] of this.warns) if (w.seen < this.t - dt * 1.5 - 1e-6) { this.wipe(w); this.warns.delete(o); }
    for (const s of this.list) if (s.T) this.arc(s, dt); else this.straight(s, dt);
    this.list = this.list.filter((s) => { if (s.dead) this.drop(s.m); return !s.dead; });
    for (const q of this.queue) if ((q.t -= dt) <= 0 && !q.owner.dead && q.owner._dying <= 0) { const p = q.owner.global_position, me = this.h._player.position, L = Math.hypot(me.x - p.x, me.z - p.z) || 1; this.shoot(q.owner, q.hit, { x: (me.x - p.x) / L, y: (me.z - p.z) / L }); }
    this.queue = this.queue.filter((q) => q.t > 0);
    for (const s of this.spots) this.spike(s, dt);
    this.spots = this.spots.filter((s) => !s.dead);
    for (const c of this.clouds) this.fog(c, dt);
    this.clouds = this.clouds.filter((c) => !c.dead);
    this.bleed(dt); this.herd();
    this.snare();
  }
  straight(s, dt) {
    s.t += dt;
    if (s.stuck !== undefined) { s.stuck += dt; s.m.material.opacity = Math.min(1, (STICK - s.stuck) * 2.5); if (s.stuck > STICK) s.dead = true; return; }
    const { h } = this, me = h._player.position, { p, v, hit } = s, home = s.back || s.foe;
    if (home) {                                                    // rìu quay về tay, hoặc đồ bay bị dội lại
      const n = s.foe ?? s.owner;
      if (n.dead || !n.visible || !h._side._enemies.some((e) => e.node === n)) { s.dead = true; return; }
      const g = n.global_position, L = v.length(); X.set(g.x - p.x, g.y + n.tall * 0.45 - p.y, g.z - p.z);
      if (X.length() < 0.6) { s.dead = true; if (s.foe) n.take_hit(Math.round(n.dmg * 2.2), true); return; }
      v.copy(X.normalize().multiplyScalar(L));
    } else if (hit.hunt) {
      const a = Math.atan2(v.z, v.x), b = Math.atan2(me.z - p.z, me.x - p.x), d = THREE.MathUtils.euclideanModulo(b - a + Math.PI, 2 * Math.PI) - Math.PI, q = a + THREE.MathUtils.clamp(d, -hit.hunt * dt, hit.hunt * dt), L = Math.hypot(v.x, v.z);
      v.x = Math.cos(q) * L; v.z = Math.sin(q) * L;
    }
    const L = v.length() * dt, n = Math.max(1, Math.ceil(L / STEP));
    for (let i = 0; i < n && !s.dead; i++) {
      p.addScaledVector(v, dt / n); s.gone += L / n;
      if (!s.foe && !s.struck && Math.hypot(p.x - me.x, p.z - me.z) < (s.k.low ? 0.85 : HIT) && p.y > me.y - 0.2 && p.y < me.y + 1.6) {
        s.struck = true;
        const r = s.owner._hit_player(!s.k.low);
        if (r === 'dội') { s.foe = s.owner; s.back = false; v.multiplyScalar(1.5); break; }
        if (r !== 'né') { s.owner._afflict(r); if (!hit.back) { s.dead = true; break; } }
      }
      if (s.foe || s.back) continue;                               // trên đường về thì bay qua hết, khỏi mắc cây
      const g = this.ph.groundAt(p.x, p.z, p.y, s.k.low ? 0.9 : 0.4);
      if (s.k.low) { if (g === null || Math.abs(g + LOW - p.y) > 0.8 || s.gone > s.max) { s.dead = true; break; } p.y = g + LOW; continue; }
      if (this.hard(p) || (g !== null && g > p.y) || s.gone > s.max) {
        if (hit.back) { s.back = true; s.struck = false; } else if (s.k.stick && s.gone <= s.max) { s.stuck = 0; } else s.dead = true;
        break;
      }
    }
    if (s.gone > s.max - 5 && !s.k.low && !hit.back && !hit.hunt && !home) v.y -= 5 * dt;      // hết đà thì chúi xuống đất
    this.pose(s, p, v);
  }
  arc(s, dt) {
    const q = Math.min(1, (s.t += dt) / s.T), { a, b, p, hit } = s, { h } = this, me = h._player.position;
    p.lerpVectors(a, b, q); p.y += Math.sin(q * Math.PI) * (0.7 + 0.16 * a.distanceTo(b));
    this.warn(s, b, hit.r, q);
    this.pose(s, p, X.subVectors(b, a));
    if (q < 1) return;
    s.dead = true;
    if (hit.cloud) { this.clouds.push({ owner: s.owner, x: b.x, y: b.y, z: b.z, r: hit.r, life: hit.cloud, t: 0, bite: 0.25 }); h._play_sfx('hiss', -12, 0.5); return; }
    const boom = hit.shot === 'bom', c = boom ? new Color(1.6, 1.05, 0.5, 1) : new Color(1.1, 1.05, 0.95, 1);
    h._spawn_hit_burst_3d(new Vector3(b.x, b.y + 0.4, b.z), c, hit.r * 2, boom ? new Color(1, 0.6, 0.2) : new Color(0.7, 0.66, 0.6), 14);
    this.quake(b, boom ? 1.4 : 0.8);
    if (Math.hypot(me.x - b.x, me.z - b.z) < hit.r + 0.15 && Math.abs(me.y - b.y) < 1.8) s.owner._hit_player(false);
  }
  /** Tiếng và rung khi có gì nện xuống at. */
  quake(at, pitch) { const me = this.h._player.position, d = Math.hypot(at.x - me.x, at.z - me.z); if (d < 16) { this.h._play_sfx('clang', -8 - d * 0.6, 0.45 * pitch); this.h._shake(0.16 * (1 - d / 20), 0.2); } }
  /** Đặt hình: mũi hướng theo v, mặt hình xoay về máy quay. */
  pose(s, p, v) {
    const { m, k } = s, cam = this.ch.camera.position;
    if (k.two) m.material.map.offset.x = (k.cell + (Math.floor(s.t * 10) % 2)) / CELLS;
    m.position.copy(p); Z.subVectors(cam, p).normalize();
    if (k.spin) { X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); m.rotateZ(-s.t * k.spin * 2 * Math.PI * Math.sign(X.dot(v) || 1)); return; }
    if (k.low) { X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); return; }
    X.copy(v).normalize(); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X);
    m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }
  /** Tơ quấn dưới chân Kael trong lúc bị chậm. */
  snare() {
    const t = this.h._p_slow_t ?? 0, me = this.h._player.position;
    if (t > 0 && this.sticky && !this.web) { const map = tex(SHOT_IMG).clone(); map.repeat.x = 1 / CELLS; map.offset.x = WEB / CELLS; map.needsUpdate = true; this.root.add(this.web = flat(map, { toneMapped: true, alphaTest: 0.3 })); this.web.scale.setScalar(1.9); }
    if (this.web) { this.web.visible = t > 0 && this.sticky; this.web.position.set(me.x, me.y + 0.05, me.z); this.web.material.opacity = Math.min(0.9, t * 2); }
  }
  /** Mỗi khung hình: ẩn khi vào nhà, xuống tàu, mở F2; ở đó thì bỏ luôn đồ đang bay. */
  update(on) { if (this.root.visible === on) return; this.root.visible = on; if (!on) this.clear_all(); }
  clear_all() { for (const s of this.list) this.drop(s.m); for (const s of [...this.spots, ...this.clouds]) s.ms?.forEach((m) => this.drop(m)); this.list = []; this.spots = []; this.clouds = []; this.queue = []; this.venom = 0; for (const w of this.warns.values()) this.wipe(w); this.warns.clear(); this.h._p_slow_t = 0; if (this.web) this.web.visible = false; }
  dispose() { this.clear_all(); this.root.removeFromParent(); this.ring.dispose(); this.disc.dispose(); this.dash.dispose(); this.geo.dispose(); }
}
