// Dàn cảnh phim của Chương 3 (đạo diễn 3D HD-2D): hỗ trợ góc quay cố định 3/4 nâng cao giống cảnh đầu game Lyra đem thuốc
// (chế độ fixed: chỉ trượt điểm nhìn mượt bằng sine, giữ nguyên góc và FOV, không rung tay cầm), đồng thời giữ tương thích cho Chương 4.
import { shared } from '../materials.js';
import * as THREE from 'three';
import { Color, Vector2, Vector3 } from '../ch1/gd.js';
import { filmSound } from '../engine/audio.js';
import { SheetSprite } from '../engine/sprite.js';
import { Actor } from '../map/actor.js';
import { MOBS } from '../map/mobs.js';
import { PIECE3 } from './filmProps.js';

const CSS = '#c1.film #c1-map, #c1.film #c1-clock, #c1.film #c1-gold, #c1.film #c1-items, #c1.film #c1-skills, #ui:has(#c1.film) #ui-obj, #ui:has(#c1.film) #ui-region { display: none; }';
const EASE = {
  sine: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
  smooth: (u) => u * u * (3 - 2 * u),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  linear: (u) => u,
};
// Góc nhìn 3/4 nâng cao (+Z, dx=0) giống hệt peacehaven.js (_cam_offset - _cam_look_add): backroom (0,4.5,10.6), church (0,6.0,12.4), outdoor (0,6.1,15.3)
const STAGE_OFFSET = {
  elf_library: [0, 4.5, 10.6],
  elf_throne: [0, 6.0, 12.4],
  elf_tea: [0, 4.8, 9.4],
  elf_spider: [0, 5.8, 11.4],
  elf_silk: [0, 5.0, 9.8],
  elf_mill: [0, 4.8, 9.4],
  dl_hall: [0, 5.4, 10.8],
  dl_inn: [0, 5.6, 11.0],
  dl_manor: [0, 4.6, 9.2],
  dl_guard: [0, 4.8, 9.6],
  dl_forge: [0, 5.0, 9.8],
  dl_vault: [0, 6.0, 11.8],
  dl_store: [0, 5.2, 10.2],
  dl_stage: [0, 5.6, 11.0],
  dl_bank: [0, 5.0, 9.8],
  dl_grove: [0, 5.3, 10.4],
  dl_clock: [0, 4.8, 9.4],
  dl_kids: [0, 4.6, 9.0],
  village: [0, 6.1, 15.3],
  default: [0, 6.0, 12.4],
};
const V = ([x, y, z]) => new THREE.Vector3(x, y, z);
const LOOKS = {
  default:      { dof: 0.16, fy: 0.54, fb: 0.24, vig: 0.30, warm: 0.02, bloom: 0.22, mote: 0.65, tint: [1.0, 1.0, 1.0] },
  dawn:         { dof: 0.26, fy: 0.55, fb: 0.22, vig: 0.38, warm: 0.04, bloom: 0.26, mote: 0.72, tint: [0.95, 0.96, 1.06] },
  dusk:         { dof: 0.28, fy: 0.54, fb: 0.22, vig: 0.42, warm: 0.08, bloom: 0.28, mote: 0.80, tint: [1.08, 0.96, 0.88] },
  night:        { dof: 0.24, fy: 0.53, fb: 0.25, vig: 0.46, warm: -0.02, bloom: 0.30, mote: 0.55, tint: [0.84, 0.92, 1.12] },
  throne:       { dof: 0.30, fy: 0.52, fb: 0.24, vig: 0.36, warm: -0.02, bloom: 0.26, mote: 0.85, tint: [0.90, 1.02, 1.06] },
  library:      { dof: 0.32, fy: 0.54, fb: 0.22, vig: 0.38, warm: 0.07, bloom: 0.28, mote: 0.90, tint: [1.06, 0.99, 0.90] },
  memoryWarm:   { dof: 0.52, fy: 0.52, fb: 0.19, vig: 0.56, warm: 0.14, bloom: 0.38, mote: 1.15, tint: [1.14, 1.02, 0.82] },
  memorySilver: { dof: 0.52, fy: 0.52, fb: 0.19, vig: 0.54, warm: -0.04, bloom: 0.40, mote: 1.15, tint: [0.88, 1.08, 1.06] },
  blood:        { dof: 0.32, fy: 0.54, fb: 0.22, vig: 0.48, warm: 0.04, bloom: 0.26, mote: 0.55, tint: [1.10, 0.88, 0.86] },
  silver:       { dof: 0.28, fy: 0.52, fb: 0.23, vig: 0.34, warm: -0.03, bloom: 0.38, mote: 1.10, tint: [0.90, 1.09, 1.05] },
  camp:         { dof: 0.26, fy: 0.54, fb: 0.24, vig: 0.40, warm: 0.07, bloom: 0.28, mote: 0.75, tint: [1.06, 0.95, 0.86] },
};

export class Film {
  constructor(c, opts = {}) {
    this.c = c; this.h = c.h; this.ch = c.ch; this.on = false; this.t = 0;
    this.fixed = !!opts.fixed; this.stageOffset = null;
    this.cam = null; this.baseFov = null; this.fovVal = null; this.driftAmp = this.fixed ? 0 : 0.045;
    this.shkAmp = 0; this.shkDur = 0; this.shkT = 0;
    this.moodCur = { ...LOOKS.default, tint: [...LOOKS.default.tint] };
    this.moodTo = LOOKS.default;
    this.actors = []; this.props = []; this.held = []; this.motes = []; this.risers = [];
    this.drops = []; this.rings = []; this.deers = []; this.breathers = []; this.torches = [];
    this.bare = []; this.wild = []; this.felled = []; this.shy = []; this.lamps = []; this.kaelStand = null;
  }

  /** Diễn một cảnh. at: gốc {x, z} trên bản đồ, hoặc mã phòng. f(film) là kịch bản. */
  async play(at, f) {
    if (!Film.css) { Film.css = document.createElement('style'); Film.css.textContent = CSS; document.head.append(Film.css); }
    const { h, ch } = this, y = typeof at === 'string' ? h.ZONE_OFFSETS[at] : null;
    this.zone = typeof at === 'string' ? at : 'village';
    this.o = y
      ? { x: y.x, y: y.y, z: y.z }
      : { x: at.x, y: Math.hypot(h._player.position.x - at.x, h._player.position.z - at.z) < 9 ? h._player.position.y : ch.physics.groundAt(at.x, at.z, 6, 10) ?? 0, z: at.z };
    this.stageOffset = V(STAGE_OFFSET[this.zone] ?? STAGE_OFFSET.default);
    this.baseFov = ch.camera.fov; this.fovVal = ch.camera.fov; this.t = 0;
    this.driftAmp = this.fixed ? 0 : 0.04; this.shkAmp = 0; this.shkT = 0;
    this.look(this.zone === 'elf_throne' ? 'throne' : this.zone === 'elf_library' ? 'library' : 'default', true);
    this.on = true; ch.g.ui.cinemaBars(true, 0.3); ch.hud.el.classList.add('film');
    try { return await f(this); } finally { this.end(); }
  }

  /** Máy nhìn xa chỗ Kael: tắt lỗ nhìn xuyên quanh Kael, không thì mặt đất gần máy bị khoét một đốm. */
  peep(on) { if (on === !this.cutR) return; if (on) { shared.uCutR.value = this.cutR; this.cutR = null; } else { this.cutR = shared.uCutR.value; shared.uCutR.value = 0.01; } }
  end() {
    this.peep(true);
    this.on = false; this.cam = null; this.job = null; this.fovJob = null;
    if (this.baseFov != null) { this.ch.camera.fov = this.baseFov; this.ch.camera.updateProjectionMatrix(); this.baseFov = this.fovVal = null; }
    this.syncKaelBack();
    for (const o of this.bare) this.ch.map.grove.hide(o, false); this.bare = [];
    for (const e of this.wild) this.ch.map.prefabs.setHidden(e, false, this.ch.physics); this.wild = [];
    for (const it of this.felled) it.off = false; if (this.felled.length) { this.felled = []; for (const t of this.ch.towns.list) t.seen = null; }
    for (const a of this.shy) a.hidden = false; this.shy = [];
    for (const a of this.actors) { if (a._pad) this.dropSilent(a._pad); if (a._blood) this.dropSilent(a._blood); a.free(); } this.actors = [];
    for (const m of this.props) m.removeFromParent();
    this.props = []; this.motes = []; this.risers = []; this.drops = []; this.rings = [];
    this.deers = []; this.breathers = []; this.torches = []; this.lamps = [];
    for (const c of this.held) {
      const a = c.a; c.acting = false; a.goal = null; a.moving = false; a.speed = c.keep;
      if (a._pad) { this.dropSilent(a._pad); a._pad = null; }
      if (a._blood) { this.dropSilent(a._blood); a._blood = null; }
      if (c.x !== undefined) { a.x = c.x; a.z = c.z; }
      this.resetPose(a, c.lies);
      a.hidden = false;
    }
    this.held = [];
    this.ch.g.ui.cinemaBars(false, 0.3); this.ch.hud.el.classList.remove('film');
  }

  resetPose(a, lies = false) {
    a.lift = 0;
    if (a.node) {
      a.node._floor = true;
      a.node.rotation = new Vector3(0, 0, 0);
      a.node.scale = new Vector3(1, 1, 1);
    }
    a.setPose?.(lies ? 'lie' : null, lies ? { loop: true, speed: 4.5 } : {});
    if (a.spr) a.spr.modulate = new Color(...(a.tint ?? [1, 1, 1]), 1);
  }

  dropSilent(m) { if (!m) return; m.removeFromParent(); const i = this.props.indexOf(m); if (i >= 0) this.props.splice(i, 1); }

  // ------------------------------------------------------------ âm thanh foley
  sfx(kind, vol = 1, pitch = 1) { filmSound(kind, vol, pitch); }

  // ------------------------------------------------------------ chỉnh màu / DOF / vignette
  look(name = 'default', instant = false) {
    const p = typeof name === 'string' ? (LOOKS[name] ?? LOOKS.default) : { ...LOOKS.default, ...name };
    this.moodTo = p;
    if (instant) this.moodCur = { ...p, tint: [...p.tint] };
  }
  grade(u) {
    const m = this.moodCur;
    u.dof_strength.value = m.dof;
    u.focus_y.value = m.fy;
    u.focus_band.value = m.fb;
    u.vignette_strength.value = m.vig;
    u.warmth.value = m.warm;
    u.bloom_strength.value = m.bloom;
    u.mote_intensity.value = m.mote;
    u.grade_tint.value.set(m.tint[0], m.tint[1], m.tint[2]);
  }

  // ------------------------------------------------------------ máy quay
  stage(offset) { this.stageOffset = V(offset); this.driftAmp = 0; }
  fixedCam(target, zoom = 1) {
    if (this.moon && this.ch.host._is_night) this.moonlight(target);
    const l = V(target), off = this.stageOffset ?? V(STAGE_OFFSET[this.zone] ?? STAGE_OFFSET.default);
    return { p: l.clone().addScaledVector(off, zoom), l };
  }
  /** Ánh trăng đi theo điểm nhìn, để cảnh đêm vẫn thấy mặt người (chỉ các chuỗi phụ bật moon). */
  moonlight(t) {
    if (!this.lamps.includes(this.moonLamp)) this.moonLamp = this.lamp(0, 0, 0, 2.6, 12, [0.78, 0.88, 1]);
    const q = V(t); this.moonLamp.pos.set(this.o.x + q.x, this.o.y + q.y + 2.4, this.o.z + q.z + 2.2);
  }
  /** Đặt máy ở góc 3/4 cố định (+Z, dx=0) giống cutscene Lyra đem thuốc, giữ nguyên FOV. */
  shot(target, opts = {}) {
    const { p, l } = this.fixedCam(target, opts.zoom ?? 1);
    this.view([p.x, p.y, p.z], [l.x, l.y, l.z], { drift: 0, look: opts.look, instant: opts.instant });
  }
  /** Trượt điểm nhìn mượt bằng sine-ease (như _frame_shot của peacehaven.js), không đổi góc hay FOV. */
  focus(target, T = 0.9, zoom = 1, easeKind = 'sine') {
    const { p, l } = this.fixedCam(target, zoom);
    if (!this.cam) { this.shot(target, { zoom }); return Promise.resolve(); }
    return this.pan([p.x, p.y, p.z], [l.x, l.y, l.z], T, easeKind);
  }
  view(p, l, opts = {}) {
    this.job = null; this.cam = { p: V(p), l: V(l) };
    if (opts.fov != null && !this.fixed) { this.fovVal = opts.fov; this.ch.camera.fov = opts.fov; this.ch.camera.updateProjectionMatrix(); }
    if (opts.drift != null) this.driftAmp = this.fixed ? 0 : opts.drift;
    if (opts.look) this.look(opts.look, !!opts.instant);
    this.clear(this.cam.p, this.cam.l);
  }
  /** Dọn cây và người đứng chen giữa máy quay và chỗ nhìn; hết cảnh thì trả lại. */
  clear(p, l) {
    const { o } = this, dx = l.x - p.x, dz = l.z - p.z, L2 = dx * dx + dz * dz || 1;
    const far = (q) => { const x = q.x - o.x - p.x, z = q.z - o.z - p.z, t = (x * dx + z * dz) / L2, u = Math.max(-0.1, Math.min(0.95, t)); return [Math.hypot(x - u * dx, z - u * dz), t]; };
    if (this.zone === 'village') for (const q of this.ch.map.objects) if (q.pre.inst && !q.cut && Math.abs(q.x - o.x) < 60 && Math.abs(q.z - o.z) < 60) { const [d, t] = far(q); if (d < 1.9 + Math.max(0, Math.min(1, t)) * 0.9) { this.ch.map.grove.hide(q, true); this.bare.push(q); } }
    if (this.zone === 'village') for (const e of this.ch.map.prefabs.ents.values()) if (e.sprite && !e.off && Math.abs(e.at.x - o.x) < 60 && Math.abs(e.at.z - o.z) < 60) { const [d, t] = far(e.at); if (d < 1.9 + Math.max(0, Math.min(1, t)) * 0.9) { this.ch.map.prefabs.setHidden(e, true, this.ch.physics); this.wild.push(e); } }
    if (this.moon && this.zone === 'village') this.clearTown(far);
    for (const c of this.c.cast) if (c.on && !c.acting && !c.a.hidden) { const [d, t] = far(c.a); if (d < 1.1 && t < 0.8) { c.a.hidden = true; this.shy.push(c.a); } }
  }
  /** Cây trong thành phố Elf chen trước ống kính: không vẽ trong lúc diễn (town.batch bỏ qua món có off). */
  clearTown(far) {
    const t = this.ch.towns.list.find((q) => q.id === 'sylvalen' && q.ready); if (!t) return;
    const c = this.c.elf, k = t.loose.side;
    for (const K of t.batch.kinds.values()) for (const it of K.items) if (!it.off) { const tree = /^(cây|cổ thụ|thân cây|song thụ|vòm lá|cầu treo)/.test(it.id); if (!tree && it.h < 4) continue; const [d, u] = far({ x: c.x + it.x * k, z: c.z + it.z }); if (tree ? u < 0.92 && d < Math.max(1.6, it.r * 0.95) : u < 0.1 && d < it.r) { it.off = true; this.felled.push(it); } }
    if (this.felled.length) t.seen = null;
  }
  /** Đưa máy tới (p, l) trong T giây. */
  pan(p, l, T, easeKind = 'smooth') {
    const a = this.cam.p.clone(), b = this.cam.l.clone(), A = V(p), B = V(l), job = this.job = {}, ef = EASE[easeKind] ?? EASE.smooth;
    this.clear(A, B);
    return this.c.anim(T, (u) => { if (this.job !== job || !this.cam) return; const k = ef(u); this.cam.p.lerpVectors(a, A, k); this.cam.l.lerpVectors(b, B, k); });
  }
  /** Quét cung tròn quanh điểm center. */
  orbit(center, r0, r1, a0, a1, y0, y1, T, easeKind = 'smooth') {
    const ct = V(center), job = this.job = {}, ef = EASE[easeKind] ?? EASE.smooth;
    this.cam ??= { p: ct.clone(), l: ct.clone() };
    return this.c.anim(T, (u) => {
      if (this.job !== job || !this.cam) return;
      const k = ef(u), r = r0 + (r1 - r0) * k, ang = a0 + (a1 - a0) * k, y = y0 + (y1 - y0) * k;
      this.cam.p.set(ct.x + Math.sin(ang) * r, y, ct.z + Math.cos(ang) * r);
      this.cam.l.copy(ct);
    });
  }
  /** Kéo / nới ống kính mượt (dolly zoom). */
  fov(deg, T = 0.8) {
    if (this.fixed) return Promise.resolve();
    const from = this.fovVal ?? this.ch.camera.fov, job = this.fovJob = {};
    if (T <= 0.01) { this.fovVal = deg; this.ch.camera.fov = deg; this.ch.camera.updateProjectionMatrix(); return Promise.resolve(); }
    return this.c.anim(T, (u) => { if (this.fovJob !== job) return; this.fovVal = from + (deg - from) * EASE.smooth(u); this.ch.camera.fov = this.fovVal; this.ch.camera.updateProjectionMatrix(); });
  }
  drift(amp = 0.04) { this.driftAmp = this.fixed ? 0 : amp; }
  shake(amp = 0.08, dur = 0.35) { this.shkAmp = Math.max(this.shkAmp, amp); this.shkDur = Math.max(0.05, dur); this.shkT = dur; }

  // ------------------------------------------------------------ diễn viên & diễn xuất
  extra(sheet, x, z, o = {}) {
    const a = new Actor(this.h, { sheet, tint: o.tint, scale: o.scale, glow: o.glow, zone: this.zone, x: this.o.x + x, z: this.o.z + z, y: this.o.y, speed: o.speed ?? 2 });
    const k = MOBS[sheet];
    if (k?.rows === 24) a.make = function () { Actor.prototype.make.call(this); Object.assign(this.spr, { vframes: 24, pixel_size: k.px }); this.spr.offset = new Vector2(0, 33); };
    if (this.zone !== 'village') a.afloat = this.o.y;
    if (o.dir) this.face(a, ...o.dir);
    this.actors.push(a); a.warm().draw(0, true);
    if (o.alpha != null && a.spr) a.spr.modulate = new Color(...(a.tint ?? [1, 1, 1]), o.alpha);
    if (o.down) this.lie(a, true, { blood: o.blood, breathe: o.breathe ?? false });
    if (o.kneel) this.kneel(a, true, { sfx: false });
    if (o.torch) this.torchAttach(a, ...(Array.isArray(o.torch) ? o.torch : [0.32, 0.0, 0.14]));
    return a;
  }
  take(id) {
    const c = this.c.cast.find((q) => q.id === id);
    c.a.hidden = false; c.a.warm();
    if (!this.held.includes(c)) { this.held.push(c); c.keep = c.a.speed; }
    c.acting = true;
    return c.a;
  }
  face(a, dx, dz) { a.dir = this.h._vec_to_dir8(new Vector2(dx, dz)); }
  /** Đặt nhân vật nằm bằng animation xương thật (không co kéo scale hay lật phẳng billboard). */
  lie(a, on = true, { blood = false, pad = true, breathe = true } = {}) {
    if (!on) {
      if (a._pad) { this.dropSilent(a._pad); a._pad = null; }
      if (a._blood) { this.dropSilent(a._blood); a._blood = null; }
      this.resetPose(a, false); return;
    }
    if (!a.node) a.draw(0, true);
    const lx = a.x - this.o.x, lz = a.z - this.o.z;
    if (pad && !a._pad) a._pad = this.prop('thảm nằm', lx, 0, lz - 0.18, 0.18);
    if (blood && !a._blood) a._blood = this.prop('vũng máu', lx + 0.16, 0, lz + 0.25, 0.2);
    a.node._floor = true;
    a.node.rotation = new Vector3(0, 0, 0);
    a.node.scale = new Vector3(1, 1, 1);
    a.lift = 0;
    a.setPose?.('lie', breathe ? { loop: true, speed: 4.5 } : { loop: false, frame: 0 });
  }
  /** Quỳ gối bằng animation xương thật (không co kéo scale Y). */
  kneel(a, on = true, { sfx = true } = {}) {
    if (!a.node) a.draw(0, true);
    a.lift = 0;
    a.node.rotation = new Vector3(0, 0, 0);
    a.node.scale = new Vector3(1, 1, 1);
    if (on) {
      a.setPose?.('kneel', { loop: true, speed: 9 });
      if (sfx) { this.sfx('cloth', 0.45, 0.95); this.puff(a.x - this.o.x, 0.08, a.z - this.o.z, [0.45, 0.42, 0.34], 4, 0.45); }
    } else {
      a.setPose?.(null);
      if (sfx) this.sfx('cloth', 0.35, 1.15);
    }
  }
  /** Ngã gục bằng khung xương thật: loạng choạng -> khuỵu gối -> ngã xuống đất (không co kéo). */
  async collapse(a, dur = 0.78, { blood = false, pad = true, breathe = false } = {}) {
    if (!a.node) a.draw(0, true);
    const lx = a.x - this.o.x, lz = a.z - this.o.z;
    if (pad && !a._pad) a._pad = this.prop('thảm nằm', lx, 0, lz - 0.18, 0.14);
    a.node._floor = true;
    a.node.rotation = new Vector3(0, 0, 0);
    a.node.scale = new Vector3(1, 1, 1);
    a.lift = 0;
    await this.c.anim(dur, (u) => {
      a.setPose?.('collapse', { loop: false, frame: Math.min(11, Math.floor(u * 12)) });
    });
    a.setPose?.('lie', breathe ? { loop: true, speed: 4.5 } : { loop: false, frame: 0 });
    if (blood && !a._blood) a._blood = this.prop('vũng máu', lx + 0.16, 0, lz + 0.24, 0.2);
    this.sfx('thud', 0.65, 0.95); this.puff(lx, 0.12, lz, [0.46, 0.42, 0.34], 8, 0.8); this.shake(0.07, 0.22);
  }
  /** Run rẩy / ôm ngực bằng khung xương thật (không co kéo scale). */
  tremble(a, dur = 0.9) {
    if (!a.node) a.draw(0, true);
    const prev = a.pose;
    a.setPose?.('tremble', { loop: true, speed: 12 });
    return this.c.anim(dur, (u) => {
      if (u >= 1) a.setPose?.(prev, prev === 'kneel' ? { loop: true, speed: 9 } : {});
    });
  }
  /** Cúi đầu / gật đầu bằng khớp cổ xương thật (giữ nguyên tư thế đứng hoặc đang quỳ). */
  nod(a, dur = 0.48) {
    if (!a.node) a.draw(0, true);
    const wasKneel = a.pose === 'kneel', poseName = wasKneel ? 'kneel_nod' : 'nod';
    return this.c.anim(dur, (u) => {
      a.setPose?.(poseName, { loop: false, frame: Math.min(11, Math.floor(u * 12)) });
      if (u >= 1) a.setPose?.(wasKneel ? 'kneel' : null, wasKneel ? { loop: true, speed: 9 } : {});
    });
  }
  /** Mờ dần (xuất hiện hoặc tan biến mượt bằng alpha của Sprite3D). */
  fade(a, to = 0, T = 0.9) {
    if (!a.spr) a.draw(0, true);
    const col = a.tint ?? [1, 1, 1], from = a.spr?.modulate.a ?? 1;
    return this.c.anim(T, (u) => {
      if (!a.spr) return;
      const al = Math.max(0, Math.min(1, from + (to - from) * EASE.smooth(u)));
      a.spr.modulate = new Color(col[0], col[1], col[2], al);
      if (al <= 0.01 && to === 0) a.hidden = true; else a.hidden = false;
    });
  }
  /** Tan thành lá bạc & đốm sáng mượt (dùng cho cảnh ký ức). */
  async dissolve(a, col = [0.85, 1.1, 1.05], T = 1.2) {
    const lx = a.x - this.o.x, lz = a.z - this.o.z;
    this.leaves(lx, 0.9, lz, 18, 0.55); this.riseMotes(lx, 0.5, lz, col[0] > 1 ? '#ffe7a6' : '#c8fff0', 12, 0.6);
    this.puff(lx, 0.85, lz, col, 10, 1.3); this.sfx('chime', 0.45, col[0] > 1 ? 1.15 : 0.95);
    await this.fade(a, 0, T);
  }
  /** Đi tới (x, z) của cảnh. */
  walk(a, x, z, speed = 1.7) {
    a.setPose?.(null);
    const to = { x: this.o.x + x, z: this.o.z + z }, d = Math.hypot(to.x - a.x, to.z - a.z);
    if (d < 0.05) return Promise.resolve();
    const T = d / speed + 0.04; a.speed = speed; a.go(to.x, to.z); let last = 0, st = 0;
    return this.c.anim(T, (u) => {
      const dt = (u - last) * T; last = u; a.step(dt);
      if ((st += dt) > Math.max(0.24, 0.52 / speed)) { st = 0; this.sfx('step', 0.14, 0.95 + Math.random() * 0.15); }
      if (u >= 1) { a.moving = false; a.goal = null; }
    });
  }

  // ------------------------------------------------------------ Kael (dùng diễn viên thay thế để bước đi thật!)
  ensureKaelStand() {
    if (this.kaelStand) return this.kaelStand;
    const p = this.h._player.position;
    if (this.h._player_spr) this.h._player_spr.visible = false;
    const k = this.kaelStand = new Actor(this.h, { sheet: 'kael', x: p.x, z: p.z, y: p.y, zone: this.zone, speed: 1.7 });
    if (this.zone !== 'village') k.afloat = this.o.y;
    k.dir = this.h._p_dir_idx ?? 0;
    this.actors.push(k); k.draw(0, true);
    return k;
  }
  syncKaelBack() {
    const k = this.kaelStand;
    if (!k) return;
    const p = this.h._player.position;
    p.x = k.x; p.z = k.z;
    if (this.zone === 'village') { const y = this.ch.physics.groundAt(k.x, k.z, k.y + 1.5, 4); if (y !== null) p.y = y; }
    this.h._p_dir_idx = k.dir;
    if (this.h._player_spr) this.h._player_spr.visible = true;
    this.kaelStand = null;
  }
  kael(x, z, dx, dz) {
    const { h, o } = this, p = h._player; p.position.x = o.x + x; p.position.z = o.z + z;
    if (this.zone === 'village') { const y = this.ch.physics.groundAt(p.position.x, p.position.z, p.position.y + 1.5, 4); if (y !== null) p.position.y = y; }
    this.turn(dx, dz); p.velocity.x = p.velocity.z = 0;
    if (this.kaelStand) { this.kaelStand.x = p.position.x; this.kaelStand.z = p.position.z; this.kaelStand.y = p.position.y; this.kaelStand.dir = h._p_dir_idx; this.kaelStand.moving = false; this.kaelStand.goal = null; this.kaelStand.draw(0, true); }
  }
  kaelWalk(x, z, speed = 1.6) {
    const k = this.ensureKaelStand();
    return this.walk(k, x, z, speed).then(() => { this.h._player.position.x = k.x; this.h._player.position.z = k.z; this.h._p_dir_idx = k.dir; });
  }
  kaelKneel(on = true) { return this.kneel(this.ensureKaelStand(), on); }
  kaelNod() { return this.nod(this.ensureKaelStand()); }
  turn(dx, dz) {
    const v = new Vector2(dx, dz); this.h._p_facing_vec = v; this.h._p_dir_idx = this.h._vec_to_dir8(v);
    if (this.kaelStand) this.kaelStand.dir = this.h._p_dir_idx;
  }

  // ------------------------------------------------------------ đạo cụ & hiệu ứng
  prop(id, x = 0, y = 0, z = 0, ry = 0) {
    const m = (PIECE3[id] ?? this.c.kit.pieces[id] ?? ((n) => this.c.make(n)))(id);
    m.position.set(this.o.x + x, this.ground(x, z) + y, this.o.z + z); m.rotation.y = ry;
    m.traverse((q) => { if (q.isMesh && !q.material.transparent) { q.castShadow = true; q.receiveShadow = true; } });
    this.ch.scene.add(m); this.props.push(m); return m;
  }
  torchAttach(a, dx = 0.32, dy = 0, dz = 0.14) {
    const m = this.prop('đuốc orc', a.x - this.o.x + dx, dy, a.z - this.o.z + dz);
    this.torches.push({ a, m, dx, dy, dz }); return m;
  }
  /** Ném đạo cụ bay theo đường vòng cung kèm xoay nhẹ. */
  throwObj(m, from, to, arcH = 0.9, T = 0.48, spin = 6) {
    const A = V(from), B = V(to);
    return this.c.anim(T, (u) => {
      const x = A.x + (B.x - A.x) * u, z = A.z + (B.z - A.z) * u;
      const y = A.y + (B.y - A.y) * u + Math.sin(u * Math.PI) * arcH;
      m.position.set(this.o.x + x, this.o.y + y, this.o.z + z);
      if (spin) m.rotation.set(u * spin, u * spin * 0.7, u * spin * 0.4);
    });
  }
  /** Vòng sóng âm lan rộng (tù và, cộng hưởng cung Aelion). */
  hornRing(x, y, z, col = '#ffd898', maxR = 8.5, T = 1.15) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    m.position.set(this.o.x + x, this.o.y + y, this.o.z + z);
    m.lookAt(this.ch.camera.position);
    this.ch.scene.add(m); this.props.push(m);
    this.rings.push({ m, t: 0, T, maxR }); return m;
  }
  /** Giọt nước rơi (Ilvaine tưới cây). */
  droplets(x, y, z, col = '#a6e4ff', n = 10) {
    const geo = Film.dropGeo ??= new THREE.SphereGeometry(0.028, 6, 4);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88, toneMapped: false });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(this.o.x + x + (Math.random() - 0.5) * 0.35, this.o.y + y + Math.random() * 0.25, this.o.z + z + (Math.random() - 0.5) * 0.35);
      this.ch.scene.add(m); this.props.push(m);
      this.drops.push({ m, vy: -1.1 - Math.random() * 0.8, y: this.ground(x, z) + 0.04, vx: (Math.random() - 0.5) * 0.35, vz: (Math.random() - 0.5) * 0.35 });
    }
  }
  /** Hạt bụi sáng / ký ức bay lơ lửng đi lên. */
  riseMotes(x, y, z, col = '#e8f6f2', n = 12, r = 0.9) {
    const geo = Film.moteGeo ??= new THREE.SphereGeometry(0.032, 6, 5);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.position.set(this.o.x + x + (Math.random() - 0.5) * r * 2, this.o.y + y + Math.random() * 0.5, this.o.z + z + (Math.random() - 0.5) * r * 2);
      this.ch.scene.add(m); this.props.push(m);
      this.risers.push({ m, t: Math.random() * 6, vy: 0.28 + Math.random() * 0.36, life: 2.2 + Math.random() * 1.4, age: 0 });
    }
  }
  ground(x, z) { return this.zone === 'village' ? this.ch.physics.groundAt(this.o.x + x, this.o.z + z, this.o.y + 1.5, 4) ?? this.o.y : this.o.y; }
  lamp(x, y, z, e = 2, r = 9, col = [1, 0.74, 0.42]) { const l = { pos: new THREE.Vector3(this.o.x + x, this.o.y + y, this.o.z + z), e, r, col }; this.lamps.push(l); return l; }
  drop(m) { if (!m) return; m.removeFromParent(); const i = this.props.indexOf(m); if (i >= 0) this.props.splice(i, 1); }
  /** Con tuần lộc của Seraphina (tự chuyển khung hình thở/lắc tai sống động). */
  deer(x, z, row = 6) {
    const q = new SheetSprite('hd2d/animals/reindeer.png', { hf: 12, vf: 8, px: 0.0175, offsetY: 82, shaded: true, shadow: true });
    q.root.position.set(this.o.x + x, this.ground(x, z), this.o.z + z); q.frame(0, row);
    this.ch.scene.add(q.root); this.props.push(q.root);
    this.deers.push({ q, row, t: Math.random() * 5 }); return q;
  }
  leaves(x, y, z, n = 8, r = 0.6) {
    const geo = Film.leaf ??= new THREE.PlaneGeometry(0.11, 0.055), mat = Film.leafMat ??= new THREE.MeshBasicMaterial({ color: '#d8ecea', side: THREE.DoubleSide, toneMapped: false });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(this.o.x + x + (Math.random() - 0.5) * r * 2, this.o.y + y + Math.random() * 0.9, this.o.z + z + (Math.random() - 0.5) * r);
      this.ch.scene.add(m); this.props.push(m);
      this.motes.push({ m, t: Math.random() * 6, v: 0.3 + Math.random() * 0.28, y: this.ground(x, z) + 0.035 });
    }
  }
  puff(x, y, z, col, n = 12, size = 1.6) { this.c.burst({ x: this.o.x + x, y: this.o.y + y, z: this.o.z + z }, col, n, size); }
  flash(col, a = 0.5, T = 0.8) { this.h._flash(new Color(...col, a), T); }
  async dark(f, T = 0.38) {
    const { h } = this, to = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished;
    await to(1, 0.55); await f?.(); await this.c.wait(T); await to(0, 0.72);
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt; const { o, cam, t } = this;
    // nội suy tông màu hậu kỳ mượt
    const k = Math.min(1, dt * 3.5), mc = this.moodCur, mt = this.moodTo;
    for (const key of ['dof', 'fy', 'fb', 'vig', 'warm', 'bloom', 'mote']) mc[key] += (mt[key] - mc[key]) * k;
    for (let i = 0; i < 3; i++) mc.tint[i] += (mt.tint[i] - mc.tint[i]) * k;
    // diễn viên (nhịp thở và dáng nằm/quỳ đều chạy trực tiếp trên khung xương)
    for (const a of this.actors) a.draw(dt, true);
    for (const q of this.torches) if (q.m) { const ry = this.ground(q.a.x - o.x + q.dx, q.a.z - o.z + q.dz); q.m.position.set(q.a.x + q.dx, ry + q.dy, q.a.z + q.dz); }
    // đạo cụ động (lửa đuốc, đèn dầu, sa bàn, hào quang, mồi lửa)
    for (const m of this.props) m.userData.tick?.(dt, t);
    for (const d of this.deers) { d.t += dt * 1.5; const f = Math.floor(d.t) % 8; d.q.frame(f < 6 ? f % 2 : 2 + (f % 2), d.row); }
    for (const q of this.motes) {
      if (q.m.position.y <= q.y) continue; q.t += dt;
      q.m.position.y = Math.max(q.y, q.m.position.y - q.v * dt);
      q.m.position.x += Math.sin(q.t * 2.1) * 0.25 * dt;
      q.m.rotation.set(Math.sin(q.t * 2.6) * 0.9 - 1, q.t, Math.cos(q.t * 1.7) * 0.6);
    }
    for (let i = this.risers.length - 1; i >= 0; i--) {
      const r = this.risers[i]; r.age += dt; r.t += dt;
      r.m.position.y += r.vy * dt; r.m.position.x += Math.sin(r.t * 2.4) * 0.14 * dt;
      r.m.material.opacity = Math.max(0, 0.82 * (1 - r.age / r.life));
      if (r.age >= r.life) { this.dropSilent(r.m); r.m.material.dispose(); this.risers.splice(i, 1); }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.vy -= 4.2 * dt;
      d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt;
      if (d.m.position.y <= d.y) { this.dropSilent(d.m); this.drops.splice(i, 1); }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const u = Math.min(1, r.t / r.T);
      r.m.scale.setScalar(0.3 + EASE.out(u) * r.maxR);
      r.m.material.opacity = (1 - u) * (1 - u) * 0.85;
      r.m.lookAt(this.ch.camera.position);
      if (u >= 1) { this.dropSilent(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    // máy quay + nhịp tay cầm nhẹ + rung chấn lò xo
    if (cam) {
      const c = this.ch.camera, da = this.driftAmp;
      const dx = Math.sin(t * 0.65) * da, dy = Math.sin(t * 0.48 + 1.3) * da * 0.55;
      let sx = 0, sy = 0;
      if (this.shkT > 0) {
        this.shkT = Math.max(0, this.shkT - dt);
        const a = this.shkAmp * (this.shkT / this.shkDur);
        sx = (Math.sin(t * 53.7) + Math.cos(t * 31.1)) * a * 0.5;
        sy = (Math.cos(t * 47.3) - Math.sin(t * 27.9)) * a * 0.5;
      }
      c.position.set(o.x + cam.p.x + dx + sx, o.y + cam.p.y + dy + sy, o.z + cam.p.z);
      c.lookAt(o.x + cam.l.x + sx * 0.4, o.y + cam.l.y + sy * 0.4, o.z + cam.l.z);
      c.updateMatrixWorld();
    }
  }
}
