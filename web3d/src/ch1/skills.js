// Kỹ năng của Kael ở Chương 1.
// Q — Nhát Chém Tàn Dư: sóng kiếm bay thẳng, xuyên mọi kẻ địch; ban ngày cháy lửa, ban đêm để lại vệt sáng.
// Cả hai bay về phía con chuột; chưa động tới chuột thì theo hướng Kael đang nhìn.
// E — Ấn Chú Phong Ấn: lá bùa trói chân kẻ đầu tiên trúng phải (quái đứng yên, không đánh được).
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';
import { BaseMaterial3D, Color, Input, MeshInstance3D, Node3D, OmniLight3D, QuadMesh, StandardMaterial3D, Vector2, Vector3, $add, $mul } from './gd.js';
import { GS } from './gameState.js';
import { pad } from '../engine/gamepad.js';

export const Q_COOLDOWN = 5, E_COOLDOWN = 8;
const Q_COST = 20, E_COST = 15;
const WAVE = { speed: 14, range: 8.5, radius: 1.25 };
const SEAL = { speed: 12, range: 10, radius: 0.85 };

function quad(size, tex, tint, { add = true, billboard = false } = {}) {
  const mi = new MeshInstance3D(), m = new StandardMaterial3D();
  mi.mesh = new QuadMesh();
  mi.mesh.size = size;
  Object.assign(m, { albedo_texture: tex, albedo_color: tint.copy(), transparency: 1, blend_mode: add ? BaseMaterial3D.BLEND_MODE_ADD : 0, cull_mode: 2, shading_mode: 0, render_priority: 4, billboard_mode: billboard ? 1 : 0 });
  mi.material_override = m;
  return mi;
}

export class Skills {
  q_cd = 0; e_cd = 0; shots = []; trails = [];
  constructor(host) { this.h = host; }

  /** Hướng bắn: từ Kael tới chỗ con chuột chỉ, đo ở độ cao ngang người nên chỉ vào thân quái là trúng. Kael cũng quay mặt theo. */
  _aim() {
    const h = this.h, m = Input.mouse?.at, a = pad.aim;
    if (a) { const n = new Vector2(mirror.k * a.x, a.z).normalized(); h._p_facing_vec = n; h._p_dir_idx = h._vec_to_dir8(n); h._p_face_left = n.x < 0; return n; }
    if (m) {
      const { origin: o, direction: d } = (this.ray ??= new THREE.Raycaster(), this.ray.setFromCamera(new THREE.Vector2(((m.x / innerWidth) * 2 - 1) * mirror.k, 1 - (m.y / innerHeight) * 2), h._cam.three), this.ray.ray);
      const p = h._player.position, t = (p.y + 0.8 - o.y) / d.y, v = t > 0 ? new Vector2(o.x + d.x * t - p.x, o.z + d.z * t - p.z) : new Vector2(d.x, d.z);      // chỉ lên trời thì lấy hướng nhìn ra xa
      if (v.length() > 0.25) { const n = v.normalized(); h._p_facing_vec = n; h._p_dir_idx = h._vec_to_dir8(n); h._p_face_left = n.x < 0; return n; }
    }
    const v = h._p_facing_vec;
    return v.length() > 0.01 ? v.normalized() : new Vector2(0, 1);
  }

  _ready(cd, cost) {
    const h = this.h;
    if (!h._sword_picked || cd > 0 || h._p_dash_t > 0 || h._p_sitting) return false;
    if (h._p_st < cost) { h._toast('Chưa đủ thể lực.'); return false; }
    h._p_st -= cost;
    return true;
  }

  cast_q() {
    const h = this.h;
    if (!h._sword_picked) return;
    if (h._sword_draw_t > 0 || h._sword_sheathe_t > 0) return;
    if (!h._sword_drawn) { h._draw_sword(); return; }
    if (!this._ready(this.q_cd, Q_COST)) return;
    this.q_cd = Q_COOLDOWN;
    const aim = this._aim(), fire = !h._is_night, tint = fire ? new Color(1.6, 0.85, 0.35) : new Color(1.35, 1.3, 1.0);
    const root = new Node3D();
    root.position = $add(h._player.position, new Vector3(aim.x * 0.7, 0.75, aim.y * 0.7));
    root.rotation.y = Math.atan2(-aim.y, aim.x);
    for (const [size, tilt, a] of [[3.0, -72, 1], [2.3, -58, 0.7]]) {
      const holder = new Node3D(), q = quad(new Vector2(size, size), h._slash_hero_tex, new Color(tint.r, tint.g, tint.b, a));
      holder.rotation_degrees = new Vector3(tilt, 0, 0);
      q.rotation.z = -0.1;
      holder.add_child(q);
      root.add_child(holder);
    }
    const l = new OmniLight3D();
    l.light_color = fire ? new Color(1, 0.55, 0.2) : new Color(1, 0.92, 0.65); l.light_energy = 3; l.omni_range = 6;
    root.add_child(l);
    h.add_child(root);
    const bonus = h._side ? h._side.dmg_bonus() : 0;
    this.shots.push({ kind: 'wave', root, aim, left: WAVE.range, dmg: 20 + bonus + GS.wave_level * 8 + (fire ? 8 : 0), fire, hit: new Set(), step: 0 });
    this._pose(aim);
    h._play_sfx('clang', -3, 0.72);
    h._play_sfx('hiss', -12, 1.6);
    h._shake(0.12, 0.14);
  }

  cast_e() {
    const h = this.h;
    if (!this._ready(this.e_cd, E_COST)) return;
    this.e_cd = E_COOLDOWN;
    const aim = this._aim(), root = new Node3D();
    root.position = $add(h._player.position, new Vector3(aim.x * 0.6, 0.95, aim.y * 0.6));
    const paper = quad(new Vector2(0.3, 0.44), null, new Color('f2e6b8'), { add: false }), ink = quad(new Vector2(0.12, 0.24), null, new Color('b02a2a'), { add: false });
    ink.position = new Vector3(0, 0, 0.01);
    paper.add_child(ink);
    root.add_child(paper);
    root.add_child(quad(new Vector2(1.1, 1.1), h._hit_starburst_tex, new Color(1.2, 0.4, 0.3, 0.55), { billboard: true }));
    const l = new OmniLight3D();
    l.light_color = new Color(1, 0.45, 0.3); l.light_energy = 1.8; l.omni_range = 4;
    root.add_child(l);
    h.add_child(root);
    this.shots.push({ kind: 'seal', root, paper, aim, left: SEAL.range, time: 2.5 + GS.seal_level });
    this._pose(aim);
    h._play_sfx('horn', -14, 1.9);
  }

  /** Kael ra đòn: dùng khung vung kiếm sẵn có. */
  _pose(aim) {
    const h = this.h;
    h._slash_t = 0.28;
    h._slash_row = 3;
    h._strike_dir = h._vec_to_dir8(aim);
    h._p_atk_cd = Math.max(h._p_atk_cd, 0.3);
  }

  /** Kẻ địch đang đánh được trong vùng hiện tại: {key, pos (toạ độ thế giới), hit(dmg), seal(giây)}. */
  targets() {
    const h = this.h, out = [];
    const body = (e, k = 1) => out.push({ key: e, pos: e.global_position, hit: (d) => e.take_hit(d, true), seal: (t) => { e.root_t = Math.max(e.root_t || 0, t * k); } });
    if (h._lyra_boss?.active) body(h._lyra_boss, 0.5);
    if (h._side?.boss?.active) body(h._side.boss, 0.5);
    for (const e of h._side?._enemies || []) if (e.zone === h._cur_zone && e.node.visible && !e.node.dead && !(e.node._dying > 0)) body(e.node);
    return out;
  }

  tick(dt) {
    const h = this.h;
    this.q_cd = Math.max(0, this.q_cd - dt);
    this.e_cd = Math.max(0, this.e_cd - dt);
    for (const s of [...this.shots]) {
      const wave = s.kind === 'wave', cfg = wave ? WAVE : SEAL, d = cfg.speed * dt;
      s.root.position = $add(s.root.position, new Vector3(s.aim.x * d, 0, s.aim.y * d));
      s.left -= d;
      if (!wave) s.paper.rotation.z += dt * 9;
      const p = s.root.position;
      let end = s.left <= 0;
      for (const t of this.targets()) {
        if (Math.hypot(t.pos.x - p.x, t.pos.z - p.z) > cfg.radius || s.hit?.has(t.key)) continue;
        if (wave) { s.hit.add(t.key); t.hit(s.dmg); if (s.fire) h._spawn_hit_burst_3d($add(t.pos, new Vector3(0, 0.8, 0)), new Color(1.6, 0.7, 0.25), 1.7, new Color(1, 0.5, 0.15), 8); continue; }
        t.hit(5); t.seal(s.time); this._mark(t.key, s.time); end = true;
        break;
      }
      if (wave) {
        h.mow(p.x, p.y - 0.75, p.z, cfg.radius, s.aim, false);
        s.step += d;
        if (s.step > 1.3) { s.step = 0; s.fire ? this._ember(p) : this._glow(p); }
        for (const c of s.root.get_children()) if (c.get_child(0)) c.get_child(0).material_override.albedo_color.a = Math.min(1, s.left / 2.5);
      }
      if (end) { s.root.queue_free(); this.shots.splice(this.shots.indexOf(s), 1); }
    }
    for (const t of [...this.trails]) {
      t.t -= dt;
      const k = Math.max(0, t.t / t.dur);
      if (t.light) t.light.light_energy = t.e * k;
      t.mat.albedo_color.a = t.a * k;
      if (t.spin) t.node.rotation.y += dt * t.spin;
      if (t.t <= 0 || t.node.$freed || t.owner?.dead) { t.node.queue_free(); this.trails.splice(this.trails.indexOf(t), 1); }
    }
  }

  /** Vệt sáng ban đêm nằm lại trên đường sóng kiếm. */
  _glow(p) {
    const node = new Node3D(), q = quad(new Vector2(1.5, 1.5), this.h._hit_starburst_tex, new Color(1, 0.9, 0.6, 0.5)), l = new OmniLight3D(), dur = 3 + GS.wave_level * 1.5;
    q.rotation.x = -Math.PI / 2;
    node.position = new Vector3(p.x, p.y - 0.65, p.z);
    l.position = new Vector3(0, 0.6, 0); l.light_color = new Color(1, 0.92, 0.65); l.light_energy = 1.3; l.omni_range = 4;
    node.add_child(q); node.add_child(l);
    this.h.add_child(node);
    this.trails.push({ node, mat: q.material_override, light: l, e: 1.3, a: 0.5, t: dur, dur });
  }
  _ember(p) { this.h._spawn_hit_burst_3d($add(p, new Vector3(0, -0.3, 0)), new Color(1.3, 0.55, 0.2, 0.7), 0.8, new Color(1, 0.5, 0.15), 3); }

  /** Vòng ấn đỏ quanh chân kẻ bị trói. */
  _mark(e, dur) {
    const node = new Node3D(), q = quad(new Vector2(1.7, 1.7), this.h._hit_starburst_tex, new Color(1.3, 0.35, 0.25, 0.9));
    q.rotation.x = -Math.PI / 2;
    node.position = new Vector3(0, 0.08, 0);
    node.add_child(q);
    e.add_child(node);
    this.trails.push({ node, mat: q.material_override, a: 0.9, t: dur, dur, spin: 2.4, owner: e });
  }
}
