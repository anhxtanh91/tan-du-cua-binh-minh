// Dàn cảnh phim của Chương 3: máy quay riêng, diễn viên và đạo cụ tạm, hai dải đen. Diễn bằng hình trước, lời chỉ giữ câu không thể thay bằng hình.
// Toạ độ trong cảnh tính từ gốc của cảnh (giữa phòng, hay một chỗ trên bản đồ). Xong cảnh thì mọi thứ tạm đều được cất.
import * as THREE from 'three';
import { Color, Vector2, Vector3 } from '../ch1/gd.js';
import { SheetSprite } from '../engine/sprite.js';
import { Actor } from '../map/actor.js';
import { MOBS } from '../map/mobs.js';
import { PIECE3 } from './filmProps.js';

const CSS = '#c1.film #c1-map, #c1.film #c1-clock, #c1.film #c1-gold, #c1.film #c1-items, #c1.film #c1-skills, #ui:has(#c1.film) #ui-obj, #ui:has(#c1.film) #ui-region { display: none; }';
const ease = (u) => u * u * (3 - 2 * u), V = ([x, y, z]) => new THREE.Vector3(x, y, z);

export class Film {
  constructor(c) { this.c = c; this.h = c.h; this.ch = c.ch; this.on = false; this.cam = null; this.actors = []; this.props = []; this.held = []; this.motes = []; this.bare = []; this.wild = []; this.shy = []; this.lamps = []; }
  /** Diễn một cảnh. at: gốc {x, z} trên bản đồ, hoặc mã phòng. f(film) là kịch bản. */
  async play(at, f) {
    if (!Film.css) { Film.css = document.createElement('style'); Film.css.textContent = CSS; document.head.append(Film.css); }
    const { h, ch } = this, y = typeof at === 'string' ? h.ZONE_OFFSETS[at] : null;
    this.zone = typeof at === 'string' ? at : 'village'; this.o = y ? { x: y.x, y: y.y, z: y.z } : { x: at.x, y: Math.hypot(h._player.position.x - at.x, h._player.position.z - at.z) < 9 ? h._player.position.y : ch.physics.groundAt(at.x, at.z, 6, 10) ?? 0, z: at.z };
    this.on = true; ch.g.ui.cinemaBars(true); ch.hud.el.classList.add('film');
    try { return await f(this); } finally { this.end(); }
  }
  end() {
    this.on = false; this.cam = null; this.job = null; for (const o of this.bare) this.ch.map.grove.hide(o, false); this.bare = []; for (const e of this.wild) this.ch.map.prefabs.setHidden(e, false, this.ch.physics); this.wild = []; for (const a of this.shy) a.hidden = false; this.shy = []; for (const a of this.actors) a.free(); this.actors = [];
    for (const m of this.props) m.removeFromParent(); this.props = []; this.motes = []; this.lamps = [];
    for (const c of this.held) { c.acting = false; c.a.goal = null; c.a.moving = false; c.a.speed = c.keep; c.a.lift = c.lies ? 0.34 : 0; if (c.x !== undefined) { c.a.x = c.x; c.a.z = c.z; } if (c.a.node) c.a.node.rotation = new Vector3(0, 0, c.lies ? Math.PI / 2 : 0); c.a.hidden = false; } this.held = [];
    this.ch.g.ui.cinemaBars(false); this.ch.hud.el.classList.remove('film');
  }

  // ------------------------------------------------------------ máy quay: p là chỗ đặt máy, l là chỗ nhìn
  view(p, l) { this.job = null; this.cam = { p: V(p), l: V(l) }; this.clear(this.cam.p, this.cam.l); }
  /** Dọn cây và người đứng chen giữa máy quay và chỗ nhìn; hết cảnh thì trả lại. */
  clear(p, l) {
    const { o } = this, dx = l.x - p.x, dz = l.z - p.z, L2 = dx * dx + dz * dz || 1, far = (q) => { const x = q.x - o.x - p.x, z = q.z - o.z - p.z, t = (x * dx + z * dz) / L2, u = Math.max(-0.1, Math.min(0.95, t)); return [Math.hypot(x - u * dx, z - u * dz), t]; };
    if (this.zone === 'village') for (const q of this.ch.map.objects) if (q.pre.inst && !q.cut && Math.abs(q.x - o.x) < 60 && Math.abs(q.z - o.z) < 60) { const [d, t] = far(q); if (d < 1.9 + Math.max(0, Math.min(1, t)) * 0.9) { this.ch.map.grove.hide(q, true); this.bare.push(q); } }
    if (this.zone === 'village') for (const e of this.ch.map.prefabs.ents.values()) if (e.sprite && !e.off && Math.abs(e.at.x - o.x) < 60 && Math.abs(e.at.z - o.z) < 60) { const [d, t] = far(e.at); if (d < 1.9 + Math.max(0, Math.min(1, t)) * 0.9) { this.ch.map.prefabs.setHidden(e, true, this.ch.physics); this.wild.push(e); } }
    for (const c of this.c.cast) if (c.on && !c.acting && !c.a.hidden) { const [d, t] = far(c.a); if (d < 1.1 && t < 0.8) { c.a.hidden = true; this.shy.push(c.a); } }
  }
  /** Đưa máy tới (p, l) trong T giây. Không chờ cũng được: cảnh cứ diễn trong lúc máy trôi. */
  pan(p, l, T) { const a = this.cam.p.clone(), b = this.cam.l.clone(), A = V(p), B = V(l), job = this.job = {}; this.clear(A, B); return this.c.anim(T, (u) => { if (this.job !== job || !this.cam) return; this.cam.p.lerpVectors(a, A, ease(u)); this.cam.l.lerpVectors(b, B, ease(u)); }); }

  // ------------------------------------------------------------ diễn viên
  /** Người tạm. o: tint, scale, glow, dir [dx, dz], down (nằm), kneel (quỳ). */
  extra(sheet, x, z, o = {}) {
    const a = new Actor(this.h, { sheet, tint: o.tint, scale: o.scale, glow: o.glow, zone: this.zone, x: this.o.x + x, z: this.o.z + z, y: this.o.y, speed: o.speed ?? 2 });
    const k = MOBS[sheet]; if (k?.rows === 24) a.make = function () { Actor.prototype.make.call(this); Object.assign(this.spr, { vframes: 24, pixel_size: k.px }); this.spr.offset = new Vector2(0, 33); };      // hình quái có thêm 8 dòng ra đòn
    if (this.zone !== 'village') a.afloat = this.o.y; if (o.dir) this.face(a, ...o.dir); this.actors.push(a); a.draw(0, true); if (o.down) this.lie(a); if (o.kneel) this.kneel(a); return a;
  }
  /** Mượn một người của chương để diễn; hết cảnh thì trả về chỗ cũ. */
  take(id) { const c = this.c.cast.find((q) => q.id === id); c.a.hidden = false; if (!this.held.includes(c)) { this.held.push(c); c.keep = c.a.speed; } c.acting = true; return c.a; }
  face(a, dx, dz) { a.dir = this.h._vec_to_dir8(new Vector2(dx, dz)); }
  lie(a, on = true) { if (a.node) a.node.rotation = new Vector3(0, 0, on ? Math.PI / 2 : 0); a.lift = on ? 0.34 : 0; }
  kneel(a, on = true) { a.lift = on ? -0.42 : 0; }
  /** Đi tới (x, z) của cảnh; xong khi tới nơi. */
  walk(a, x, z, speed = 1.7) {
    const to = { x: this.o.x + x, z: this.o.z + z }, T = Math.hypot(to.x - a.x, to.z - a.z) / speed + 0.05; a.speed = speed; a.go(to.x, to.z); let last = 0;
    return this.c.anim(T, (u) => { a.step((u - last) * T); last = u; if (u >= 1) { a.moving = false; a.goal = null; } });
  }
  kael(x, z, dx, dz) {
    const { h, o } = this, p = h._player; p.position.x = o.x + x; p.position.z = o.z + z; if (this.zone === 'village') { const y = this.ch.physics.groundAt(p.position.x, p.position.z, p.position.y + 1.5, 4); if (y !== null) p.position.y = y; }
    this.turn(dx, dz); p.velocity.x = p.velocity.z = 0;
  }
  turn(dx, dz) { const v = new Vector2(dx, dz); this.h._p_facing_vec = v; this.h._p_dir_idx = this.h._vec_to_dir8(v); }

  // ------------------------------------------------------------ đạo cụ
  prop(id, x = 0, y = 0, z = 0, ry = 0) { const m = (PIECE3[id] ?? this.c.kit.pieces[id] ?? ((n) => this.c.make(n)))(id); m.position.set(this.o.x + x, this.ground(x, z) + y, this.o.z + z); m.rotation.y = ry; m.traverse((q) => { if (q.isMesh && !q.material.transparent) { q.castShadow = true; q.receiveShadow = true; } }); this.ch.scene.add(m); this.props.push(m); return m; }
  /** Độ cao mặt đất ở (x, z) của cảnh. */
  ground(x, z) { return this.zone === 'village' ? this.ch.physics.groundAt(this.o.x + x, this.o.z + z, this.o.y + 1.5, 4) ?? this.o.y : this.o.y; }
  /** Đèn soi cho cảnh đêm (dùng chung dàn đèn của Chương 1). */
  lamp(x, y, z, e = 2, r = 9, col = [1, 0.74, 0.42]) { const l = { pos: new THREE.Vector3(this.o.x + x, this.o.y + y, this.o.z + z), e, r, col }; this.lamps.push(l); return l; }
  drop(m) { m.removeFromParent(); this.props.splice(this.props.indexOf(m), 1); }
  /** Con tuần lộc của Seraphina. */
  deer(x, z, row = 6) { const q = new SheetSprite('hd2d/animals/reindeer.png', { hf: 12, vf: 8, px: 0.0175, offsetY: 82, shaded: true, shadow: true }); q.root.position.set(this.o.x + x, this.o.y, this.o.z + z); q.frame(0, row); this.ch.scene.add(q.root); this.props.push(q.root); return q; }
  /** Lá bạc rơi quanh (x, y, z). */
  leaves(x, y, z, n = 8, r = 0.6) {
    const geo = Film.leaf ??= new THREE.PlaneGeometry(0.11, 0.055), mat = Film.leafMat ??= new THREE.MeshBasicMaterial({ color: '#d5e6e6', side: THREE.DoubleSide, toneMapped: false });
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.position.set(this.o.x + x + (Math.random() - 0.5) * r * 2, this.o.y + y + Math.random() * 0.8, this.o.z + z + (Math.random() - 0.5) * r); this.ch.scene.add(m); this.props.push(m); this.motes.push({ m, t: Math.random() * 6, v: 0.34 + Math.random() * 0.3, y: this.o.y + 0.03 }); }
  }
  puff(x, y, z, col, n = 12, size = 1.6) { this.c.burst({ x: this.o.x + x, y: this.o.y + y, z: this.o.z + z }, col, n, size); }
  flash(col, a = 0.5, T = 0.8) { this.h._flash(new Color(...col, a), T); }
  /** Màn đen giữ trong T giây, giữa lúc tối làm f. */
  async dark(f, T = 0.4) { const { h } = this, to = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished; await to(1, 0.6); await f?.(); await this.c.wait(T); await to(0, 0.8); }

  update(dt) {
    if (!this.on) return; const { o, cam } = this;
    for (const a of this.actors) a.draw(dt, true);
    for (const q of this.motes) { if (q.m.position.y <= q.y) continue; q.t += dt; q.m.position.y = Math.max(q.y, q.m.position.y - q.v * dt); q.m.position.x += Math.sin(q.t * 2.1) * 0.25 * dt; q.m.rotation.set(Math.sin(q.t * 2.6) * 0.9 - 1, q.t, Math.cos(q.t * 1.7) * 0.6); }
    if (cam) { const c = this.ch.camera; c.position.set(o.x + cam.p.x, o.y + cam.p.y, o.z + cam.p.z); c.lookAt(o.x + cam.l.x, o.y + cam.l.y, o.z + cam.l.z); c.updateMatrixWorld(); }
  }
}
