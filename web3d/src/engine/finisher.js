// Đòn kết liễu trùm, dùng chung cho Mở đầu và Chương 1: khựng hình, quay chậm, máy quay áp sát,
// Kael lướt tới, bật nhảy rồi chém xuyên qua trùm và đứng quay lưng lại; vệt chém loé lên rồi thời gian chạy tiếp.
// Mốc thời gian tính bằng giây THẬT (game.real), còn mọi thứ khác trong cảnh chạy theo game.slow.
import * as THREE from 'three';

const DASH = [0.14, 0.5], LEAP = 0.95, CUT = [1.0, 1.14], BREAK = 1.95, BACK = [2.35, 3.0];
const SLOW = [[0, 0.03], [0.12, 0.25], [CUT[0], 0.3], [CUT[1], 0.07], [BREAK, 0.45], [2.25, 1]]; // từ giây nào, chạy nhanh bao nhiêu
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;

export class Finisher {
  on = false;
  /**
   * a nối vào cảnh:
   *  scene, camera, game
   *  kael(): {x, y, z}; walk(dx, dz): đi (vướng vật cản thì dừng); dir(x, z): quay mặt
   *  pose('dash' | 'slash' | null, k 0..1); lift(y): nhấc hình Kael lên; mesh(): lưới hình Kael để in bóng mờ
   *  slash(tâm, hướng, cỡ), burst(chỗ, cỡ, hạt), word(chỗ, chữ), sfx(tên, dB, cao độ), bars(bật)
   */
  constructor(a) { this.a = a; this.fx = []; }

  /** foe: { pos(): Vector3 chân trùm, tall: chiều cao (m), tint(r, g, b) hoặc null để trả màu cũ, shift(x) }. Xong khi thời gian chạy lại bình thường. */
  play(foe) {
    if (this.on) return Promise.resolve();
    const { a } = this, k = a.kael(), f = foe.pos(), d = V(f.x - k.x, 0, f.z - k.z);
    if (d.length() < 0.05) d.set(1, 0, 0);
    d.normalize();
    Object.assign(this, { on: true, foe, d, t: 0, did: {}, ghost: 0, sh: 0.12, at: V(f.x, f.y, f.z), tall: foe.tall ?? 1.9 });
    a.dir(d.x, d.z);
    a.bars(true);
    this.clean(true);
    this.flash('#fff', 0.55, 0.22);
    return new Promise((r) => { this.done = r; });
  }

  once(key, t) { return this.t >= t && !this.did[key] && (this.did[key] = true); }
  /** Kael đi về điểm cách trùm s mét dọc hướng chém (âm: phía trước mặt trùm), mỗi giây tối đa v mét. */
  to(s, v, dt) {
    const k = this.a.kael(), x = this.at.x + this.d.x * s - k.x, z = this.at.z + this.d.z * s - k.z, l = Math.hypot(x, z), m = Math.min(l, v * dt);
    if (l > 0.02) this.a.walk((x / l) * m, (z / l) * m);
  }

  /** Gọi đầu mỗi khung hình, trước khi cảnh chạy. real: giây thật. */
  update(real) {
    this.fade(real);
    if (!this.on) return;
    const { a, foe, at, d } = this, t = (this.t += real), mid = V(at.x, at.y + this.tall * 0.52, at.z);
    this.sh = Math.max(0, this.sh - real * 0.5);
    let slow = 1;
    for (const [s, v] of SLOW) if (t >= s) slow = v;
    a.game.slow = slow;
    if (this.did.end) { if (t >= BACK[1]) this.on = false; return; }
    if (t < CUT[0]) foe.tint(1.5, 1.2, 1.2);
    if (t >= DASH[0] && t < DASH[1]) { // lướt tới trước mặt trùm
      if (this.once('dash', 0)) a.sfx('hiss', -10, 1.7);
      a.pose('dash', (t - DASH[0]) / (DASH[1] - DASH[0]));
      this.to(-2.1, 26, real);
      this.print(real, 0.05);
    } else if (t >= DASH[1] && t < CUT[0]) { // giơ kiếm, bật lên
      const k = clamp((t - DASH[1]) / (LEAP - DASH[1]), 0, 1);
      a.pose('slash', 0.02);
      a.lift(1.25 * Math.sin(k * Math.PI * 0.5));
      if (this.once('glint', DASH[1] + 0.2)) { const p = a.kael(); a.sfx('clang', -8, 2.1); this.star(V(p.x - d.x * 0.35, p.y + 2.3, p.z + 0.3), 1.1, 0.45); }
    } else if (t >= CUT[0]) { // chém xuyên qua
      const k = clamp((t - CUT[0]) / (CUT[1] - CUT[0]), 0, 1);
      a.pose('slash', 0.2 + 0.79 * k);
      a.lift(1.25 * (1 - k));
      if (t < CUT[1] + 0.12) { this.to(2.3, 40, real); this.print(real, 0.025); }
      if (this.once('cut', CUT[0] + 0.05)) {
        a.slash(at, d, 3.4 + this.tall * 0.6);
        a.burst(mid, 3.4, 22);
        a.sfx('clang', 1, 0.5); a.sfx('hiss', -2, 1.3);
        this.flash('#fff3d8', 0.8, 0.35);
        this.line(mid, d.x < 0 ? -1 : 1);
        this.sh = 0.3;
        a.word(V(at.x, at.y + this.tall + 0.55, at.z), 'KẾT LIỄU!');
      }
    }
    if (t >= CUT[0] + 0.05 && t < BREAK) { // trùm khựng lại, tối sầm, rung lên quanh vệt chém
      if (t < CUT[1] + 0.06) foe.tint(3, 3, 3); else { const k = smooth(t, CUT[1], BREAK); foe.tint(0.34 + k * 0.5, 0.26 + k * 0.3, 0.36 + k * 0.4); }
      foe.shift(Math.sin(t * 95) * 0.035 * smooth(t, 1.3, BREAK));
    }
    if (this.once('break', BREAK)) {
      foe.shift(0); foe.tint(2.4, 2.1, 2.2);
      a.burst(mid, 4.4, 30); this.star(mid, 5, 0.5);
      a.sfx('clang', 1, 0.42); a.sfx('horn', -8, 0.55);
      this.flash('#fff', 0.6, 0.6);
      this.sh = 0.34;
    }
    if (t >= BREAK + 0.45) {
      this.did.end = true;
      a.game.slow = 1; a.pose(null); a.lift(0); a.bars(false); this.clean(false); foe.tint(null);
      this.done();
    }
  }

  /** Gọi sau khi cảnh đã đặt máy quay: áp sát hai người, rồi nhả ra từ từ. */
  frame() {
    if (!this.on) return;
    const cam = this.a.camera, t = this.t, k = smooth(t, 0.08, 0.75) * (1 - smooth(t, ...BACK));
    if (k <= 0) return;
    const p = this.a.kael(), look = V((p.x + this.at.x) / 2, this.at.y + 0.55 + this.tall * 0.3, (p.z + this.at.z) / 2), dir = cam.getWorldDirection(V());
    // vẫn góc nhìn cũ của cảnh, chỉ tiến lại gần; lúc chém thì gần thêm chút nữa
    const far = (6.4 + this.tall * 0.9) * (1 - 0.12 * smooth(t, CUT[0], BREAK));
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
  /** Vệt sáng mảnh cắt chéo qua thân trùm, giữ nguyên tới lúc vỡ. */
  line(p, side) {
    const len = 3.6 + this.tall * 1.5, life = BREAK - CUT[0] + 0.15;
    for (const [h, a] of [[0.5, 0.75], [0.13, 1]]) {
      const m = this.glow(len, h, streak());
      m.material.opacity = a; m.position.copy(p); m.renderOrder = 8;
      m.quaternion.copy(this.a.camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5 * side));
      this.add(m, life, (o, k) => { o.scale.set(Math.min(1, k * 14), 1 + 0.25 * Math.sin(k * 60) + (k > 0.85 ? (k - 0.85) * 22 : 0), 1); o.material.opacity = a * (k > 0.85 ? (1 - k) / 0.15 : 1); });
    }
  }

  /** Chớp trắng trên thẻ riêng: màn chớp của Chương 1 do host.js tự tô từng khung, không đụng vào. */
  flash(color, alpha, dur) {
    const ui = this.a.game.ui, e = this.el ??= ui.el.flash.parentNode.insertBefore(document.createElement('div'), ui.el.flash);
    e.className = 'fxl'; e.style.background = color; e.style.pointerEvents = 'none';
    e.animate([{ opacity: alpha }, { opacity: 0 }], { duration: dur * 1000, fill: 'forwards' });
  }
  clean(on) { const { root, el } = this.a.game.ui; root.classList.toggle('finish', on); if (on) el.toast.innerHTML = ''; }
  stop() { if (this.on) this.clean(false); this.el?.remove(); this.el = null; this.a.game.slow = 1; this.on = false; }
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
