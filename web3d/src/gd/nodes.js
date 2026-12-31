// Cây nút kiểu Godot trên three.js: nút, tín hiệu, tween, đồng hồ hẹn giờ, đầu vào. Phần vẽ nằm ở render.js.
import * as THREE from 'three';
import { Vector2, Vector3, Color, Dict, $c } from './math.js';

// ------------------------------------------------------------ tín hiệu: connect / emit, và `await tinHieu`
export class Signal {
  #cbs = []; #wait = [];
  connect(f) { this.#cbs.push(f); }
  emit(...a) { for (const f of [...this.#cbs]) f(...a); const w = this.#wait; this.#wait = []; for (const r of w) r(a[0]); }
  then(res) { this.#wait.push(res); }
}

let nextId = 1;
export class GdObject {
  $id = nextId++;
  #meta = null;
  has_method(n) { return typeof this[n] === 'function'; }
  get(k) { return this[k] ?? null; }
  set(k, v) { this[k] = v; }
  set_meta(k, v) { (this.#meta ??= new Map()).set(k, v); }
  get_meta(k, def = null) { return this.#meta?.has(k) ? this.#meta.get(k) : def; }
  has_meta(k) { return !!this.#meta?.has(k); }
  toString() { return `<${this.constructor.name}#${this.$id}>`; }
}

// ------------------------------------------------------------ cây cảnh: tạm dừng, hẹn giờ, tween
class Tree {
  paused = false;
  process_frame = new Signal();
  timers = []; tweens = new Set(); trash = []; procs = new Set(); groups = new Map();
  handled = false;
  root = null;
  reset() { CollisionShape3D.all.clear(); this.paused = false; this.timers = []; this.tweens.clear(); this.trash = []; this.procs.clear(); this.groups.clear(); this.root = null; this.process_frame = new Signal(); }
  create_timer(t) { const o = { t, timeout: new Signal() }; this.timers.push(o); return o; }
  get_nodes_in_group(g) { return [...(this.groups.get(g) || [])].filter((n) => !n.$freed); }
  step(dt) {
    for (const t of [...this.timers]) { t.t -= dt; if (t.t <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.timeout.emit(); } }
    for (const tw of [...this.tweens]) if (!this.paused || tw.always) tw.step(dt);
    for (const n of [...this.procs]) if (!n.$freed && (!this.paused || n.process_mode === Node.PROCESS_MODE_ALWAYS)) n._process(dt);
    this.process_frame.emit();
  }
  sweep() { for (const n of this.trash) n.get_parent()?.remove_child(n); this.trash.length = 0; }
}
export const tree = new Tree();
/** Khung nhìn ảo 480 x 270 của giao diện. */
export const viewport = { get_visible_rect: () => ({ size: new Vector2(480, 270) }), set_input_as_handled() { tree.handled = true; } };

const E = Math;
const TRANS = {
  0: (t) => t, 1: (t) => 1 - E.cos((t * E.PI) / 2), 2: (t) => t ** 5, 3: (t) => t ** 4, 4: (t) => t * t, 5: (t) => (t === 0 ? 0 : 2 ** (10 * (t - 1))),
  6: (t) => (t === 0 || t === 1 ? t : -(2 ** (10 * t - 10)) * E.sin(((t * 10 - 10.75) * 2 * E.PI) / 3)), 7: (t) => t ** 3, 8: (t) => 1 - E.sqrt(1 - t * t),
  10: (t) => t * t * (2.70158 * t - 1.70158),
};
const ease = (trans, mode, t) => {
  const f = TRANS[trans] || TRANS[0];
  if (mode === 0) return f(t);
  if (mode === 1) return 1 - f(1 - t);
  return t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2;
};
const mix = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : a.lerp(b, k));
class Tweener {
  constructor(o) { Object.assign(this, o); this.t = 0; }
  /** tween_property(…).finished cũng chờ được, như chờ cả tween. */
  get finished() { return this.tw.finished; }
  set_trans(v) { this.trans = v; return this; }
  set_ease(v) { this.ez = v; return this; }
  set_delay(v) { this.delay = v; return this; }
  step(tw, dt) {
    this.t += dt;
    if (this.fn) { this.fn(); return true; }
    const t = this.t - (this.delay || 0);
    if (t < 0) return false;
    if (this.obj) {
      if (this.obj.$freed) return true;
      const [p, sub] = this.prop;
      if (this.from === undefined) this.from = sub ? this.obj[p][sub] : $c(this.obj[p]);
      const k = this.dur <= 0 ? 1 : E.min(1, t / this.dur);
      const v = k >= 1 ? this.to : mix(this.from, this.to, ease(this.trans ?? tw.trans, this.ez ?? tw.ez, k));
      if (sub) { const o = this.obj[p]; o[sub] = v; if (p.startsWith('global')) this.obj[p] = o; } else this.obj[p] = $c(v);
    }
    return t >= this.dur;
  }
}
export class Tween extends GdObject {
  static TRANS_LINEAR = 0; static TRANS_SINE = 1; static TRANS_QUAD = 4; static TRANS_CUBIC = 7; static TRANS_BACK = 10;
  static EASE_IN = 0; static EASE_OUT = 1; static EASE_IN_OUT = 2; static TWEEN_PAUSE_PROCESS = 2;
  finished = new Signal();
  groups = []; par = false; next = false; trans = 0; ez = 2; always = false; i = 0;
  constructor(node) { super(); this.node = node; tree.tweens.add(this); }
  set_trans(v) { this.trans = v; return this; }
  set_ease(v) { this.ez = v; return this; }
  set_parallel(v = true) { this.par = v; return this; }
  set_pause_mode(m) { this.always = m === 2; return this; }
  parallel() { this.next = true; return this; }
  chain() { this.brk = true; return this; }
  add(t) { t.tw = this; if (this.groups.length && !this.brk && (this.par || this.next)) this.groups.at(-1).push(t); else this.groups.push([t]); this.next = this.brk = false; return t; }
  tween_property(obj, path, to, dur) { return this.add(new Tweener({ obj, prop: path.split(':'), to: $c(to), dur })); }
  tween_callback(fn) { return this.add(new Tweener({ fn })); }
  tween_interval(dur) { return this.add(new Tweener({ dur })); }
  kill() { tree.tweens.delete(this); }
  step(dt) {
    if (this.node?.$freed) { this.kill(); return; }
    let g = this.groups[this.i];
    while (g) {
      const todo = g.filter((t) => !t.done);
      for (const t of todo) if (t.step(this, dt)) t.done = true;
      if (g.some((t) => !t.done)) return;
      g = this.groups[++this.i]; dt = 0;
      if (g && !g.every((t) => t.fn)) return;
    }
    this.kill();
    this.finished.emit();
  }
}

// ------------------------------------------------------------ nút
export class GdNode extends GdObject {
  name = ''; process_mode = 0; $freed = false;
  _kids = []; _up = null; _groups = null;
  add_child(c) { if (c._up) c._up.remove_child(c); c._up = this; this._kids.push(c); this._o3 && c._o3 && this._o3.add(c._o3); c._entered?.(); }
  remove_child(c) { const i = this._kids.indexOf(c); if (i >= 0) this._kids.splice(i, 1); c._o3?.parent?.remove(c._o3); c._up = null; }
  get_child(i) { return this._kids.at(i); }
  get_children() { return [...this._kids]; }
  get_parent() { return this._up; }
  get_tree() { return tree; }
  get_viewport() { return viewport; }
  create_tween() { return new Tween(this); }
  queue_free() { if (this.$freed) return; const mark = (n) => { n.$freed = true; n._freed?.(); n._kids.forEach(mark); }; mark(this); tree.trash.push(this); }
  is_ancestor_of(n) { for (let p = n?._up; p; p = p._up) if (p === this) return true; return false; }
  add_to_group(g) { (this._groups ??= new Set()).add(g); if (!tree.groups.has(g)) tree.groups.set(g, new Set()); tree.groups.get(g).add(this); }
  is_in_group(g) { return !!this._groups?.has(g); }
  set_process(on) { if (on) tree.procs.add(this); else tree.procs.delete(this); }
  set_physics_process() {}
}
export const Node = GdNode;
Node.PROCESS_MODE_INHERIT = 0; Node.PROCESS_MODE_ALWAYS = 3; Node.PROCESS_MODE_DISABLED = 4;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Node3D extends GdNode {
  _p = new Vector3(); _r = new Vector3(); _sc = new Vector3(1, 1, 1);
  visible = true;
  _o3 = new THREE.Object3D();
  constructor() { super(); this._o3.rotation.order = 'YXZ'; this._o3.userData.gd = this; }
  get position() { return this._p; } set position(v) { this._p.set(v); }
  get rotation() { return this._r; } set rotation(v) { this._r.set(v); }
  get scale() { return this._sc; } set scale(v) { this._sc.set(v); }
  get rotation_degrees() { const k = 180 / Math.PI; return new Vector3(this._r.x * k, this._r.y * k, this._r.z * k); }
  set rotation_degrees(v) { const k = Math.PI / 180; this._r.set({ x: v.x * k, y: v.y * k, z: v.z * k }); }
  show() { this.visible = true; }
  hide() { this.visible = false; }
  is_visible_in_tree() { for (let n = this; n; n = n._up) if (n.visible === false) return false; return true; }
  _local(m = new THREE.Matrix4()) { return m.compose(_p.set(this._p.x, this._p.y, this._p.z), _q.setFromEuler(_e.set(this._r.x, this._r.y, this._r.z, 'YXZ')), _s.set(this._sc.x, this._sc.y, this._sc.z)); }
  _plain() { const r = this._r, s = this._sc; return !r.x && !r.y && !r.z && s.x === 1 && s.y === 1 && s.z === 1; }
  _world() { const m = this._local(); for (let n = this._up; n instanceof Node3D; n = n._up) m.premultiply(n._local(_m)); return m; }
  get global_position() {
    let x = this._p.x, y = this._p.y, z = this._p.z;
    for (let n = this._up; n instanceof Node3D; n = n._up) {
      if (!n._plain()) { const e = this._world().elements; return new Vector3(e[12], e[13], e[14]); }
      x += n._p.x; y += n._p.y; z += n._p.z;
    }
    return new Vector3(x, y, z);
  }
  set global_position(v) {
    if (!(this._up instanceof Node3D)) { this._p.set(v); return; }
    const w = _p.clone().set(v.x, v.y, v.z).applyMatrix4(this._up._world().invert());
    this._p.set(w);
  }
  look_at(target, up = Vector3.UP) {
    const g = this.global_position;
    _m.lookAt(new THREE.Vector3(g.x, g.y, g.z), new THREE.Vector3(target.x, target.y, target.z), new THREE.Vector3(up.x, up.y, up.z));
    _e.setFromRotationMatrix(_m, 'YXZ');
    this._r.set(_e);
  }
  rotate_object_local(axis, a) {
    _q.setFromEuler(_e.set(this._r.x, this._r.y, this._r.z, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(axis.x, axis.y, axis.z), a));
    this._r.set(_e.setFromQuaternion(_q, 'YXZ'));
  }
}

export class WeakRef_ { constructor(o) { this.o = o; } get_ref() { return this.o; } }

// ------------------------------------------------------------ va chạm: chỉ giữ dữ liệu, physics.js dùng
export class CollisionObject3D extends Node3D {}
export class StaticBody3D extends CollisionObject3D {}
export class CollisionShape3D extends Node3D {
  /** Mọi khối bật/tắt được đang có trong cảnh (cổng, song sắt, dốc dựng lúc chơi). */
  static all = new Set();
  shape = null; disabled = false;
  constructor() { super(); CollisionShape3D.all.add(this); }
  _freed() { CollisionShape3D.all.delete(this); }
}
export class BoxShape3D extends GdObject { size = new Vector3(1, 1, 1); }

// ------------------------------------------------------------ dữ liệu môi trường (scene đọc rồi áp lên three)
export class Environment extends GdObject {
  static BG_COLOR = 1; static BG_SKY = 2;
  background_mode = 2; background_color = new Color(); ambient_light_color = new Color(1, 1, 1); ambient_light_energy = 0.4;
  fog_enabled = true; fog_light_color = new Color(); fog_density = 0.01;
  sky = { sky_material: { sky_top_color: new Color(), sky_horizon_color: new Color() } };
}

// ------------------------------------------------------------ đầu vào: mã phím = KeyboardEvent.code
export const KEY_A = 'KeyA', KEY_B = 'KeyB', KEY_C = 'KeyC', KEY_D = 'KeyD', KEY_E = 'KeyE', KEY_F = 'KeyF', KEY_G = 'KeyG', KEY_J = 'KeyJ', KEY_K = 'KeyK', KEY_L = 'KeyL', KEY_M = 'KeyM',
  KEY_N = 'KeyN', KEY_Q = 'KeyQ', KEY_S = 'KeyS', KEY_T = 'KeyT', KEY_W = 'KeyW', KEY_X = 'KeyX', KEY_1 = 'Digit1', KEY_2 = 'Digit2', KEY_3 = 'Digit3', KEY_4 = 'Digit4',
  KEY_KP_1 = 'Numpad1', KEY_KP_2 = 'Numpad2', KEY_KP_3 = 'Numpad3', KEY_KP_4 = 'Numpad4', KEY_LEFT = 'ArrowLeft', KEY_RIGHT = 'ArrowRight', KEY_UP = 'ArrowUp', KEY_DOWN = 'ArrowDown',
  KEY_SPACE = 'Space', KEY_ENTER = 'Enter', KEY_ESCAPE = 'Escape', KEY_SHIFT = 'ShiftLeft', MOUSE_BUTTON_LEFT = 0, MOUSE_BUTTON_RIGHT = 2;
export const Input = {
  keys: new Set(), mouse: { left: false, right: false },
  is_key_pressed(k) { return this.keys.has(k) || (k === KEY_SHIFT && this.keys.has('ShiftRight')); },
  is_mouse_button_pressed(b) { return b === 0 ? this.mouse.left : this.mouse.right; },
};
export class InputEventKey { constructor(code) { this.physical_keycode = this.keycode = code; this.pressed = true; this.echo = false; } }
export class InputEventMouseButton { constructor(b) { this.button_index = b; this.pressed = true; } }
export const Time = { get_ticks_msec: () => performance.now() };

export { THREE, Dict };
