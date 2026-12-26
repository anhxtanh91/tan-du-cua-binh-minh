// Đòn kết liễu trùm, dùng chung cho Mở đầu và Chương 1: khựng hình, quay chậm, máy quay áp sát, Kael ra đòn cuối.
// Trùm trúng chém thì phun máu, ngã nguyên người và nằm lại đó (corpse.js), không đứt đôi, không nổ. Riêng Malakor (foe.light) tan thành ánh sáng.
// Các kiểu đòn nằm ở STYLES (cuối file), bốc xoay vòng như bốc thăm nên phải ra hết mọi kiểu mới lặp lại.
// Trùm còn sống để nói chuyện (foe.spared) thì dùng kiểu "tha": Kael dừng lưỡi kiếm lại, trùm quỵ xuống, không nổ.
// Mốc thời gian tính bằng giây THẬT (game.real), còn mọi thứ khác trong cảnh chạy theo game.slow.
import * as THREE from 'three';
import { Fallen, Radiance, waist } from './corpse.js';
import { Blood } from './gore.js';

const TAIL = 1.15, BACK = [1.05, 1.75], CALM = 0.05, FAR = 80; // sau khi trùm gục (ngã xong sau chừng 1,2 giây): bao lâu thì trả lại điều khiển, máy quay nhả ra lúc nào
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export class Finisher {
  on = false;
  /**
   * a nối vào cảnh:
   *  scene, camera, game
   *  kael(): {x, y, z}; walk(dx, dz): đi (vướng vật cản thì dừng); dir(x, z): quay mặt
   *  pose('dash' | 'slash' | null, k 0..1, hàng 1..3); lift(y): nhấc hình Kael lên; mesh(): lưới hình Kael để in bóng mờ
   *  slash(tâm, hướng, cỡ, ngả, xoay), burst(chỗ, cỡ, hạt), word(chỗ, chữ), sfx(tên, dB, cao độ), bars(bật)
   */
  constructor(a) { this.a = a; this.fx = []; this.bodies = []; }

  /** foe: { pos(): chân trùm, tall: chiều cao (m), spared, gore: chất máu (khoá TONES trong gore.js), light: tan thành ánh sáng thay vì ngã, mesh(): lưới hình trùm, base(): ma trận chỗ đứng thật của hình, hide(): cất hình trùm đi (thay bằng cái xác), tint(r, g, b) hoặc null để trả màu cũ, shift(x), kneel(0..1) }. Xong khi thời gian chạy lại bình thường. */
  play(foe, style) {
    if (this.on) return Promise.resolve();
    const { a } = this, k = a.kael(), f = foe.pos(), d = V(f.x - k.x, 0, f.z - k.z);
    if (d.length() < 0.05) d.set(1, 0, 0);
    d.normalize();
    const name = foe.spared ? 'tha' : STYLES[style] ? style : draw();
    Object.assign(this, { on: true, foe, d, t: 0, did: {}, ghost: 0, sh: 0.12, at: V(f.x, f.y, f.z), tall: foe.tall ?? 1.9, up: 0, hurt: null, blood: null, name, s: STYLES[name] });
    const m = foe.mesh?.();
    m?.updateWorldMatrix(true, false);
    this.waist = (m && waist(m, foe.base?.() ?? m.matrixWorld)) ?? f.y + this.tall * 0.52;
    a.dir(d.x, d.z);
    a.bars(true);
    this.clean(true);
    this.flash('#fff', 0.55, 0.22);
    return new Promise((r) => { this.done = r; });
  }

  once(key, t) { return this.t >= t && !this.did[key] && (this.did[key] = true); }
  /** Điểm quanh trùm: s mét dọc hướng chém (âm: phía trước mặt trùm), w mét lệch sang bên. */
  spot(s, w = 0) { return [this.at.x + this.d.x * s - this.d.z * w, this.at.z + this.d.z * s + this.d.x * w]; }
  /** Kael đi về spot(s, w), mỗi giây tối đa v mét. */
  to(s, v, dt, w = 0) {
    const k = this.a.kael(), [X, Z] = this.spot(s, w), x = X - k.x, z = Z - k.z, l = Math.hypot(x, z), m = Math.min(l, v * dt);
    if (l > 0.02) this.a.walk((x / l) * m, (z / l) * m);
  }
  /** Lướt trong khoảng giây a..b tới spot(s, w), để lại bóng mờ. */
  dash(a, b, s, dt, w = 0) {
    if (this.t < a || this.t >= b) return;
    if (this.once(`dash${a}`, a)) this.a.sfx('hiss', -10, 1.7);
    this.a.pose('dash', part(this.t, a, b));
    this.to(s, 26, dt, w);
    this.print(dt, 0.05);
  }
  lift(y) { this.up = y; this.a.lift(y); }
  get mid() { return V(this.at.x, this.waist, this.at.z); }
  /** Ánh loé trên lưỡi kiếm. */
  glint(t, size = 1.1) { if (this.once(`glint${t}`, t)) { const p = this.a.kael(), { d } = this; this.a.sfx('clang', -8, 2.1); this.star(V(p.x - d.x * 0.35, p.y + 1.5 + this.up, p.z + 0.3), size, 0.45); } }
  /** Một nhát trúng: vệt sáng loé nghiêng góc ang (radian) qua thân trùm rồi để lại vết thương. big: nhát quyết định. */
  hit(key, t, ang, big = true) {
    if (!this.once(key, t)) return;
    const { a, at, d, mid } = this;
    this.hurt ??= this.t;
    if (big) this.ang = ang;
    this.line(mid, ang, this.foe.spared ? 0.55 : big ? 0.45 : 0.25, big ? 1 : 0.6);
    if (!this.foe.spared) this.wound(mid, ang, big);
    if (this.foe.spared || this.foe.gore === 'đá') a.burst(mid, big ? 0.9 : 0.7, big ? 12 : 5); // tia lửa thép; trùm khác thì máu bắn ra
    a.sfx('clang', big ? 1 : -5, big ? 0.5 : 1.1 + 0.25 * Math.random());
    this.sh = Math.max(this.sh, big ? 0.3 : 0.1);
    if (!big) return;
    a.sfx('hiss', -2, 1.3);
    this.flash('#fff3d8', 0.75, 0.35);
    a.word(V(at.x, at.y + this.tall + 0.55, at.z), this.s.word ?? 'KẾT LIỄU!');
  }
  /** Vết thương đỏ ở lại sau ánh kiếm, máu toé ra theo chiều lưỡi kiếm. */
  wound(p, ang, big) {
    const src = this.foe.mesh();
    if (!this.blood) this.bodies.push(this.blood = new Blood(this.a.scene, this.at, this.foe.gore, !!src?.material.isMeshLambertMaterial));
    const s = this.d.x < 0 ? -1 : 1, c = Math.cos(ang), v = V(Math.abs(c) < 0.1 ? 0.25 * s : Math.abs(c) * s, Math.max(0.25, Math.abs(Math.sin(ang)) * 0.8), 0.15);
    if (!big) p = p.clone().add(V((Math.random() - 0.5) * this.tall * 0.3, (Math.random() - 0.5) * this.tall * 0.35)); // nhát phụ mỗi nhát một chỗ
    this.blood.spray(p, v, big ? 126 : 36, (big ? 4.4 : 3) + this.tall * 0.4, big ? 0.38 : 0.3);
    const m = this.glow(this.tall * (big ? 0.85 : 0.55), this.tall * (big ? 0.075 : 0.05), streak()), life = this.s.brk - this.t;
    Object.assign(m.material, { blending: THREE.NormalBlending, color: new THREE.Color(this.blood.tone.drop[2]) });
    m.position.copy(p); m.renderOrder = 7;
    m.quaternion.copy(this.a.camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang));
    this.add(m, life, () => {});
  }
  arc(size, tilt, roll, dir = this.d) { this.a.slash(this.at, dir, (3.4 + this.tall * 0.6) * size, tilt, roll); }

  /** Gọi đầu mỗi khung hình, trước khi cảnh chạy. real: giây thật. */
  update(real) {
    this.fade(real);
    const k0 = this.a.kael();
    this.bodies = this.bodies.filter((b) => { b.update(b === this.blood && this.on ? real * clamp(this.a.game.slow * 1.4, 0.3, 1) : real); if (Math.hypot(b.at.x - k0.x, b.at.z - k0.z) < FAR) return true; b.free(); return false; });
    if (!this.on) return;
    const { a, foe, s } = this, t = (this.t += real), { brk } = s;
    this.sh = Math.max(0, this.sh - real * 0.5);
    let slow = 1;
    for (const [q, v] of [[0, 0.03], [0.12, 0.25], ...s.slow, [brk, foe.spared ? 0.45 : 0.4], [brk + (foe.spared ? 0.3 : 0.8), 1]]) if (t >= q) slow = v;
    a.game.slow = slow;
    if (this.did.end) { if (t >= brk + BACK[1]) this.on = false; return; }
    if (this.hurt === null) foe.tint(1.5, 1.2, 1.2);
    s.run(this, t, real);
    if (this.hurt !== null && t < brk - CALM) { // trùm trúng đòn: trắng loé, tối sầm rồi rung lên quanh vệt chém
      const e = t - this.hurt, k = part(e, 0.1, brk - this.hurt);
      if (e < 0.12) foe.tint(3, 3, 3); else if (foe.spared) foe.tint(1.15, 1.05, 1.1); else foe.tint(0.34 + k * 0.5, 0.26 + k * 0.3, 0.36 + k * 0.4);
      foe.shift(Math.sin(t * 95) * 0.035 * (foe.spared ? 1 - smooth(e, 0.1, 0.4) : k));
    }
    if (!foe.spared) {
      if (this.once('calm', brk - CALM)) { foe.shift(0); foe.tint(null); } // trả màu thật trước khi thay bằng xác
      if (this.once('split', brk)) {
        const m = foe.mesh();
        m?.updateWorldMatrix(true, false);
        if (m?.material.map?.image?.width) {
          const b = foe.base?.() ?? m.matrixWorld;
          this.bodies.push(foe.light ? new Radiance(a.scene, m, b, this.at) : new Fallen(a.scene, m, b, this.at, this.ang, Math.sign(this.d.x) || 1, a.kael().x > this.at.x ? -1 : 1, this.blood));
        } // ảnh chưa tải kịp thì thôi xác
        foe.hide();
        a.sfx('clang', -3, 0.8); a.sfx('hiss', -8, 0.8);
      }
      if (!foe.light && this.once('thud', brk + 1.0)) { a.sfx('clang', -12, 0.35); this.sh = 0.12; }
    }
    if (t >= brk + TAIL) {
      this.did.end = true;
      a.game.slow = 1; a.pose(null); this.lift(0); a.bars(false); this.dim(0); this.clean(false); foe.shift(0); foe.tint(null);
      this.done();
    }
  }

  /** Gọi sau khi cảnh đã đặt máy quay: áp sát hai người, rồi nhả ra từ từ. */
  frame() {
    if (!this.on) return;
    const cam = this.a.camera, { t, s } = this, k = smooth(t, 0.08, 0.75) * (1 - smooth(t, s.brk + BACK[0], s.brk + BACK[1]));
    if (k <= 0) return;
    const p = this.a.kael(), look = V((p.x + this.at.x * 2) / 3, this.at.y + 0.55 + this.tall * 0.3 + this.up * 0.3, (p.z + this.at.z * 2) / 3), dir = cam.getWorldDirection(V());
    // vẫn góc nhìn cũ của cảnh, chỉ tiến lại gần; lúc trúng đòn thì gần thêm chút nữa
    const far = (6.4 + this.tall * 0.9 + (s.wide ?? 0) + this.up * 0.6) * (1 - 0.12 * (this.hurt === null ? 0 : smooth(t, this.hurt, s.brk)));
    cam.position.lerp(look.addScaledVector(dir, -far), k);
    if (this.sh > 0) { cam.position.x += (Math.random() - 0.5) * this.sh; cam.position.y += (Math.random() - 0.5) * this.sh; }
    cam.updateMatrixWorld();
  }

  // ------------------------------------------------------------ hình vẽ riêng: bóng mờ, vệt chém, sao loé
  add(m, life, grow) { this.a.scene.add(m); this.fx.push({ m, t: 0, life, a: m.material.opacity, grow }); }
  fade(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i], k = (f.t += dt) / f.life;
      if (k >= 1) { this.a.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); this.fx.splice(i, 1); continue; }
      if (f.grow) f.grow(f.m, k); else f.m.material.opacity = f.a * (1 - k);
    }
  }
  print(dt, gap) {
    if ((this.ghost -= dt) > 0) return;
    this.ghost = gap;
    const s = this.a.mesh();
    if (!s?.material?.map) return;
    const m = new THREE.Mesh(s.geometry.clone(), new THREE.MeshBasicMaterial({ map: this.a.freeze?.(s.material.map) ?? s.material.map, color: new THREE.Color(0.55, 0.85, 1.6), transparent: true, opacity: 0.6, alphaTest: 0.05, depthWrite: false, side: THREE.DoubleSide }));
    s.updateWorldMatrix(true, false);
    m.matrixAutoUpdate = false; m.matrix.copy(s.matrixWorld);
    this.add(m, 0.42);
  }
  glow(w, h, map) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.6, 1.45, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })); }
  star(p, size, life) {
    const m = this.glow(size, size, ray());
    m.position.copy(p); m.renderOrder = 9; m.quaternion.copy(this.a.camera.quaternion);
    this.add(m, life, (o, k) => { const s = 0.3 + Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.9; o.scale.set(s, s, 1); o.material.opacity = 1 - k; });
  }
  /** Vệt sáng mảnh nghiêng góc ang cắt qua thân trùm, rồi tắt để lộ vết thương. */
  line(p, ang, life, k = 1) {
    const len = (3.6 + this.tall * 1.5) * k;
    for (const [h, a] of [[0.5 * k, 0.75], [0.13 * k, 1]]) {
      const m = this.glow(len, h, streak());
      m.material.opacity = a; m.position.copy(p); m.renderOrder = 8;
      m.quaternion.copy(this.a.camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang));
      this.add(m, life, (o, q) => { o.scale.set(Math.min(1, q * 14), 1 + 0.25 * Math.sin(q * 60) + (q > 0.85 ? (q - 0.85) * 22 : 0), 1); o.material.opacity = a * (q > 0.85 ? (1 - q) / 0.15 : 1); });
    }
  }
  /** Khe nứt sáng toả ra trên mặt đất quanh trùm, và một vòng chấn động. */
  crack(life) {
    const { at } = this;
    for (let i = 0; i < 9; i++) {
      const len = 1.6 + Math.random() * 1.9, t = (i / 9) * 6.283 + Math.random() * 0.4, m = this.glow(len, 0.3, streak());
      m.rotation.set(-Math.PI / 2, 0, t); m.position.set(at.x + Math.cos(t) * len * 0.5, at.y + 0.07, at.z - Math.sin(t) * len * 0.5);
      this.add(m, life, (o, q) => { o.scale.set(Math.min(1, q * 10), 1, 1); o.material.opacity = 1 - q * q; });
    }
    const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    r.rotation.x = -Math.PI / 2; r.position.set(at.x, at.y + 0.09, at.z);
    this.add(r, 0.7, (o, q) => { const e = 0.4 + 5.6 * (1 - (1 - q) ** 3); o.scale.set(e, e, 1); o.material.opacity = 1 - q; });
  }
  /** Đốm sáng quanh Kael bị hút vào lưỡi kiếm. */
  gather(p) {
    const t = Math.random() * 6.283, r = 1.2 + Math.random() * 1.3, from = V(Math.cos(t) * r, Math.sin(t) * r * 0.8, 0.2), m = this.glow(0.34, 0.34, ray());
    m.position.copy(p).add(from); m.renderOrder = 9; m.quaternion.copy(this.a.camera.quaternion);
    this.add(m, 0.32, (o, q) => { o.position.copy(p).addScaledVector(from, 1 - q); o.material.opacity = Math.min(1, q * 4); });
  }

  /** Chớp trắng trên thẻ riêng: màn chớp của Chương 1 do host.js tự tô từng khung, không đụng vào. */
  flash(color, alpha, dur) {
    const ui = this.a.game.ui, e = this.el ??= ui.el.flash.parentNode.insertBefore(document.createElement('div'), ui.el.flash);
    e.className = 'fxl'; e.style.background = color; e.style.pointerEvents = 'none';
    e.animate([{ opacity: alpha }, { opacity: 0 }], { duration: dur * 1000, fill: 'forwards' });
  }
  /** Tối cả cảnh lại (0: sáng như cũ). */
  dim(k) {
    const ui = this.a.game.ui, e = this.dark ??= ui.root.insertBefore(document.createElement('div'), ui.root.firstChild);
    Object.assign(e.style, { background: '#04030a', pointerEvents: 'none', transition: `opacity ${k ? 0.3 : 0.1}s`, opacity: k }); e.className = 'fxl';
  }
  clean(on) { const { root, el } = this.a.game.ui; root.classList.toggle('finish', on); if (on) el.toast.innerHTML = ''; }
  stop() { for (const b of this.bodies) b.free(); this.bodies = []; if (this.on) this.clean(false); this.el?.remove(); this.dark?.remove(); this.el = this.dark = null; this.blood = null; this.a.game.slow = 1; this.on = false; }
}

const cache = {};
/** Ảnh sáng vẽ bằng công thức: f(x, y) với x, y từ -1 tới 1 cho độ sáng 0..1. */
function glowTex(name, W, H, f) {
  if (cache[name]) return cache[name];
  const d = new Uint8Array(W * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[(y * W + x) * 4 + 3] = 255 * clamp(f((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1), 0, 1);
  const t = cache[name] = new THREE.DataTexture(d, W, H);
  t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
const streak = () => glowTex('streak', 64, 16, (x, y) => (1 - Math.abs(x)) ** 0.6 * Math.max(0, 1 - Math.abs(y) / (0.12 + 0.88 * (1 - Math.abs(x)))));
const ray = () => glowTex('ray', 64, 64, (x, y) => { const r = Math.hypot(x, y); return Math.max(0, 1 - r) * (0.02 / (Math.abs(x) + 0.02) + 0.02 / (Math.abs(y) + 0.02) - 0.05 + 0.4 * Math.max(0, 1 - r * 3)); });

// ------------------------------------------------------------ các kiểu đòn
// brk: giây trùm gục; slow: [từ giây, tốc độ cảnh]; wide: máy quay lùi thêm mấy mét; run(f, t, dt) chạy mỗi khung cho tới lúc hết.
const STYLES = {
  /** Bật nhảy chém xuyên qua. */
  xuyên: { brk: 1.95, slow: [[1, 0.3], [1.14, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.5, -2.1, dt);
    if (t >= 0.5 && t < 1) { f.a.pose('slash', 0.02, 3); f.lift(1.25 * Math.sin(part(t, 0.5, 0.95) * 1.571)); f.glint(0.7); }
    if (t < 1) return;
    f.a.pose('slash', 0.2 + 0.79 * part(t, 1, 1.14), 3); f.lift(1.25 * (1 - part(t, 1, 1.14)));
    if (t < 1.26) { f.to(2.3, 40, dt); f.print(dt, 0.025); }
    if (f.once('arc', 1.05)) f.arc(1, -14, 74);
    f.hit('cut', 1.05, f.d.x < 0 ? -0.5 : 0.5);
  } },
  /** Vụt qua vụt lại sáu nhát từ mọi phía, mỗi nhát để lại một vệt. */
  liên_trảm: { brk: 2.5, wide: 0.6, slow: [[0.45, 0.35], [1.62, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.45, -2.2, dt);
    const n = Math.floor((t - 0.45) / 0.19), W = [[2.1, 1.1], [-1.9, -1.2], [0.3, 2], [1.8, -1.3], [-2.1, 0.9], [2.4, 0]];
    if (n < 0) return;
    if (n > 5) { f.a.pose('slash', 0.98, 3); return; }
    const [s, w] = W[n], k = f.a.kael();
    if (f.once(`turn${n}`, 0)) { const [x, z] = f.spot(s, w), l = Math.hypot(x - k.x, z - k.z) || 1; f.a.dir((x - k.x) / l, (z - k.z) / l); f.arc(n === 5 ? 1 : 0.62, [-14, -40, -64, -24, -50, -14][n], [74, 12, -38, 50, -10, 74][n], V((x - k.x) / l, 0, (z - k.z) / l)); }
    f.a.pose('slash', part(t - 0.45 - n * 0.19, 0, 0.17), (n % 3) + 1);
    f.to(s, 34, dt, w); f.print(dt, 0.03);
    f.hit(`cut${n}`, 0.45 + n * 0.19 + 0.06, [0.5, -0.6, 1.5, -0.15, 1.05, -0.95][n], n === 5);
  } },
  /** Nhảy vút lên cao, dừng giữa trời rồi bổ thẳng xuống, đất nứt ra. */
  bổ_trời: { brk: 2.15, wide: 1.2, slow: [[1.2, 0.35], [1.38, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.45, -1.7, dt);
    if (t < 0.45) return;
    if (t < 1.22) { f.a.pose('slash', 0.02, 3); f.lift(3.5 * Math.sin(part(t, 0.45, 0.85) * 1.571)); if (t < 0.85) f.print(dt, 0.05); f.glint(0.95, 2); return; }
    const k = part(t, 1.22, 1.34);
    f.a.pose('slash', 0.25 + 0.74 * k, 3); f.lift(3.5 * (1 - k * k));
    if (t < 1.4) { f.to(-0.95, 20, dt); f.print(dt, 0.018); }
    if (f.once('land', 1.33)) { f.arc(1.15, -6, 96); f.crack(1.1); f.sh = 0.5; }
    f.hit('cut', 1.33, 1.571);
  } },
  /** Xoáy vòng quanh trùm, mỗi vòng cắt một nhát ngang, nhát cuối chém ngược lên. */
  xoáy: { brk: 2.45, wide: 0.8, slow: [[0.45, 0.3], [1.72, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.45, -1.9, dt);
    if (t < 0.45) return;
    if (t < 1.5) {
      const k = part(t, 0.45, 1.5), u = Math.PI + k * k * 15.7 * 0.5 + k * 7.85, n = Math.floor(k * 5);
      f.to(Math.cos(u) * 1.9, 60, dt, Math.sin(u) * 1.9); f.print(dt, 0.03);
      const c = -Math.sin(u), w = Math.cos(u); f.a.dir(f.d.x * c - f.d.z * w, f.d.z * c + f.d.x * w);
      f.a.pose('slash', (k * 5) % 1, (n % 2) + 1);
      if (f.once(`ring${n}`, 0)) f.arc(0.8, -80, n * 65);
      f.hit(`cut${n}`, 0.45 + n * 0.21, [0.08, -0.1, 0.14, -0.06, 0.1][n], false);
      return;
    }
    if (f.once('face', 0)) f.a.dir(f.d.x, f.d.z);
    f.a.pose('slash', 0.99 * part(t, 1.5, 1.68), 2); f.lift(0.9 * Math.sin(part(t, 1.5, 1.8) * 3.1416));
    f.to(1.9, 30, dt); if (t < 1.72) f.print(dt, 0.025);
    if (f.once('arc', 1.58)) f.arc(1.1, -24, -38);
    f.hit('cut', 1.58, -0.8);
  } },
  /** Lùi lại, trời đất tối sầm, chớp mắt đã đứng sau lưng; tra kiếm xong các vết chém mới hiện ra. */
  rút_kiếm: { brk: 2.6, wide: 0.7, slow: [[0.3, 0.12], [1.62, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.42, -3, dt);
    if (t < 0.42) return;
    if (f.once('dark', 0)) f.dim(0.62);
    if (t < 1) { f.a.pose('slash', 0.02, 1); f.glint(0.8, 1.6); return; }
    f.a.pose('slash', 0.3 + 0.69 * part(t, 1, 1.08), 1);
    if (t < 1.2) { f.to(2.7, 90, dt); f.print(dt, 0.012); }
    if (f.once('whoosh', 1)) f.a.sfx('hiss', -3, 1.9);
    f.glint(1.4, 1.3);
    if (f.once('light', 1.62)) f.dim(0);
    for (let i = 0; i < 5; i++) f.hit(`cut${i}`, 1.62 + i * 0.07, [0.35, -0.7, 1.2, -0.2, 0.75][i], i === 4);
  } },
  /** Gom ánh sáng vào lưỡi kiếm, chém dấu nhân rồi lao xuyên qua giữa. */
  thập_tự: { brk: 2.4, wide: 0.6, slow: [[1.1, 0.3], [1.68, 0.07]], run(f, t, dt) {
    f.dash(0.14, 0.42, -2.5, dt);
    if (t < 0.42) return;
    const p = f.a.kael();
    if (t < 1.1) { f.a.pose('slash', 0.02, 3); if ((f.ghost -= dt) < 0) { f.ghost = 0.02; f.gather(V(p.x - f.d.x * 0.35, p.y + 1.6, p.z + 0.2)); } f.glint(0.95, 2.4); return; }
    if (t < 1.42) { f.a.pose('slash', ((t - 1.1) / 0.16) % 1, t < 1.26 ? 1 : 2); if (f.once('a1', 1.14)) f.arc(0.9, -14, 74); if (f.once('a2', 1.3)) f.arc(0.9, -14, -38); }
    f.hit('x1', 1.14, 0.785, false); f.hit('x2', 1.3, -0.785, false);
    if (t < 1.42) return;
    f.a.pose('slash', 0.3 + 0.69 * part(t, 1.46, 1.58), 3);
    if (t < 1.66) { f.to(2.4, 50, dt); f.print(dt, 0.02); }
    f.hit('cut', 1.52, 0);
  } },
  /** Trùm còn sống: đánh bật đòn cuối, dí kiếm rồi dừng tay; trùm quỵ xuống. */
  tha: { brk: 2.2, word: 'KHUẤT PHỤC!', slow: [[0.72, 0.3], [0.95, 0.12], [1.5, 0.35]], run(f, t, dt) {
    f.dash(0.14, 0.45, -1.9, dt);
    if (t < 0.45) return;
    if (t < 0.72) { f.a.pose('slash', 0.02, 2); f.glint(0.52); return; }
    f.a.pose('slash', Math.min(0.72, 0.72 * part(t, 0.72, 0.86)), 2);
    if (t < 1) { f.to(-1.15, 14, dt); f.print(dt, 0.03); }
    if (f.once('arc', 0.8)) f.arc(0.8, -24, -38);
    f.hit('cut', 0.8, -0.35);
    f.foe.kneel?.(smooth(t, 1, 1.6));
    if (f.once('drop', 1.5)) { f.a.sfx('clang', -9, 0.7); f.sh = 0.08; }
  } },
};
const BAG = 'tdbm_ket_lieu', NAMES = Object.keys(STYLES).filter((k) => k !== 'tha');
/** Bốc một kiểu đòn chưa dùng trong lượt này; nhớ cả qua những lần mở game. */
function draw() {
  let used = [];
  try { used = JSON.parse(localStorage.getItem(BAG)) ?? []; } catch { /* máy chặn lưu: vẫn bốc ngẫu nhiên */ }
  const last = used[used.length - 1];
  let left = NAMES.filter((n) => !used.includes(n));
  if (!left.length) { used = []; left = NAMES.filter((n) => n !== last); }
  const n = left[Math.floor(Math.random() * left.length)];
  try { localStorage.setItem(BAG, JSON.stringify([...used, n])); } catch { /* như trên */ }
  return n;
}
