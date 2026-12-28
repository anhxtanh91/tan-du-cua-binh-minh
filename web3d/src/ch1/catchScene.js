// Kael câu cá trong thế giới 3D: quăng câu, cần cong khi kéo, giật mạnh cho cá vọt khỏi nước theo dây,
// rồi đỡ bằng cả hai tay và cá giãy hai cái. fishing.js giữ luật chơi, ở đây chỉ có hình.
import * as THREE from 'three';
import { ImageTexture, Sprite3D, Vector2, Vector3 } from './gd.js';
import * as audio from '../engine/audio.js';
import { STAGE, UPRIGHT, bounds, drawFish, haste } from './fishMotion.js';

const D = 6;                       // mỗi điểm ảnh của Kael chia thành D x D, đủ mịn để đặt hình cá vào
const PX = 0.035;                  // cỡ điểm ảnh của Kael (m)
const HEAVE = 0.2, FLY = 1.05, PUT = 0.56; // giây ghì cần trước khi cá bật khỏi nước; giây cá tới tay; tới phần nào của đường bay thì cất cần, chìa 2 tay đón cá
const KICKS = [0.28, 0.86], KICK = 0.48, REST = 0.28, HOLD = 1.9; // hai cái giãy sinh động, độ dài mỗi cái, độ quẫy lúc nghỉ, giây trước khi hiện thẻ
const HANDS = 46.2, AXIS = 31.5;   // ngang ngực dưới/bụng (khớp tâm thân anim8/kael.png), không che mắt & râu Kael
const ZOOM = 0.52, SIDE = 0.95;    // camera tiến lại gần và nhích sang phải để Kael đứng bên trái khung câu
const ROD = 29, THROW = 0.3, DROP = 0.75; // cần dài bao nhiêu điểm ảnh; giây vung ra và giây phao chạm nước
const INK = '#2d1b1c', SKIN = ['#eeb085', '#d3966c', '#a5663f'], GLOVE = ['#7d523b', '#603d2d', '#3e2821'], STEEL = ['#8f8785', '#675e5b', '#443a39'];
const WAIT = 0, BITE = 1, REEL = 2, HAUL = 4; // trùng với các pha trong fishing.js

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
const ease = (x) => x * x * (3 - 2 * x);
const bump = (x) => (x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0);
const mix = (a, b, k) => a + (b - a) * k;

export class CatchScene {
  on = false; held = false; done = false;
  t = 0; clock = 0; near = 0;      // t: giây từ lần quăng hoặc lần giật gần nhất; near: 0 camera như cũ, 1 đã lại gần
  angle = 60; turn = 0; bend = 0; whip = 0; // cần câu: góc nâng (độ), độ cong và vận tốc của chúng

  constructor(host) {
    this.host = host;
    this.body = canvas(64 * D, 64 * D);
    this.air = canvas(STAGE.w, STAGE.h);
    this.leap = canvas(128, 128);  // cá lộn vòng trên không: xoay trong khung vẽ để ánh sáng không đổi theo
    this.wet = canvas(64, 48);
    this.tex = ImageTexture.from_canvas(this.body.canvas);
    this.fish = new Sprite3D();
    this.splash = new Sprite3D();
    this.float = new Sprite3D();
    const f = canvas(7, 10);
    [[3, 0, 1, 2, INK], [1, 2, 5, 7, INK], [2, 1, 3, 9, INK], [2, 2, 3, 3, '#f95f40'], [2, 2, 1, 1, '#ffb09a'], [2, 5, 3, 3, '#fff6cb']].forEach(([x, y, w, h, c]) => { f.fillStyle = c; f.fillRect(x, y, w, h); });
    Object.assign(this.fish, { texture: ImageTexture.from_canvas(this.leap.canvas), shaded: true, alpha_cut: 1, visible: false, render_priority: 4 });
    Object.assign(this.splash, { texture: ImageTexture.from_canvas(this.wet.canvas), pixel_size: PX, offset: new Vector2(0, 14), visible: false, render_priority: 4 });
    Object.assign(this.float, { texture: ImageTexture.from_canvas(f.canvas), pixel_size: PX * 0.8, alpha_cut: 1, visible: false, render_priority: 4 });
    this.cord = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf6eed0, transparent: true, opacity: 0.85, depthTest: false, fog: false }));
    this.cord.frustumCulled = this.cord.visible = false;
    this.cord.renderOrder = 5;
    host._o3.add(this.cord);
    for (const n of [this.fish, this.splash, this.float]) host.add_child(n);
  }

  /** Kael rút cần, quay về phía nước. */
  open() {
    const h = this.host, s = h._player_spr, p = h._player.position, w = h.water.near(p) ?? { x: p.x + 1, y: p.y, z: p.z };
    // w là mép nước gần nhất: dịch ra xa bờ thêm một chút cho phao rơi giữa dòng
    const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1;
    this.spot = new Vector3(w.x + (dx / d) * 0.7, w.y, w.z + (dz / d) * 0.7);
    this.way = dx < -0.15 ? -1 : 1;
    this.old = Object.fromEntries(['texture', 'hframes', 'vframes', 'pixel_size', 'offset', 'flip_h', 'frame'].map((k) => [k, s[k]]));
    Object.assign(s, { texture: this.tex, hframes: 1, vframes: 1, frame: 0, pixel_size: PX / D, offset: new Vector2(0, 27 * D), flip_h: false, actor: true });
    this.cam = h._cam.position.copy();
    this.near = 0;
    this.on = true;
  }

  /** Quăng câu lần mới. */
  cast() {
    this.t = 0;
    this.f = null;
    this.held = this.done = this.wetted = false;
    this.fish.visible = false;
    Object.assign(this, { angle: 80, turn: 0, bend: 0, whip: 0, age: 9 });
  }

  /** Giật cần: món vừa câu bật khỏi mặt nước. */
  begin(f) {
    this.f = f;
    this.t = 0;
    this.held = this.done = this.wetted = false;
    // cỡ cá trong tay theo cỡ thật của loài, nhưng không che mặt Kael
    const b = bounds(f), len = f.max ?? 25, tall = b ? b.hh * 2 : 40;
    this.m = Math.max(2, Math.min(len < 45 ? 2 : len < 110 ? 3 : 4, Math.floor((21 * D) / tall)));
    this.half = (tall * this.m) / D / 2;
    this.grip = Math.min(9, Math.max(5, Math.round((((b?.hw ?? 30) * this.m) / D) * 0.62)));
    this.rate = haste(f);
    this.fish.pixel_size = (PX * this.m) / D;
  }

  /** Thôi câu: trả Kael về dáng cũ, trò chơi tự đưa camera về. */
  leave() {
    if (!this.on) return;
    this.on = this.held = this.done = false;
    this.cord.visible = this.fish.visible = this.splash.visible = this.float.visible = false;
    Object.assign(this.host._player_spr, this.old, { actor: false });
  }

  /** phase: pha của trò câu; pull: con cá đang ghì ở đâu, -1..1; bite: { nib, sub } từ fishing.js. */
  update(dt, phase, pull = 0, bite = null) {
    if (!this.on) return;
    const h = this.host, p = h._player.position;
    this.t += dt;
    this.clock += dt;
    this.age += dt;
    const fly = this.f ? Math.min(1, Math.max(0, (this.t - HEAVE) / (FLY - HEAVE))) : 0;
    if (this.f) {
      if (!this.wetted && this.t >= HEAVE) { this.wetted = true; this.plop(1, 0.55); }
      if (!this.held && this.t >= FLY) { this.held = true; audio.play('audio/drip.wav', -4, 0.8); }
      this.done = this.t >= FLY + HOLD;
    }
    if (this.f && fly >= PUT) this.cradle(this.t - FLY);
    else this.angling(dt, phase, pull, bite);
    this.soar(fly);
    this.string(phase, fly, pull, bite);
    this.spray();
    this.tex.t.needsUpdate = true;
    // khung hình tính từ chỗ Kael đứng, nên đứng sát mép bản đồ cậu vẫn ở giữa vùng nét
    this.near = Math.min(1, this.near + dt / 0.7);
    const e = ease(this.near), o = h._cam_offset, c = this.cam, z = 1 - ZOOM;
    h._cam.position = new Vector3(mix(c.x, p.x + o.x * z + SIDE, e), mix(c.y, p.y + 0.45 + o.y * z, e), mix(c.z, p.z + o.z * z, e));
  }

  /** Điểm (x, y) trong khung của Kael nằm ở đâu ngoài thế giới. */
  at(x, y, z = 0) { const p = this.host._player.position; return new Vector3(p.x + (x - AXIS) * PX, p.y + (59 - y) * PX, p.z + z); }
  /** Như at() nhưng tính cả đoạn hình nhân vật được kéo về phía camera (gd/render.js), để dây bám đúng đầu cần. */
  end(x, y) {
    const v = this.at(x, y), p = this.host._player.position, c = this.host._cam.position, d = 0.45 / Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
    return new Vector3(v.x + (c.x - p.x) * d, v.y + (c.y - p.y) * d, v.z + (c.z - p.z) * d);
  }
  /** Tâm con cá trong khung của Kael (hàng điểm ảnh, tính từ trên). */
  get level() { return HANDS + 1 - this.half * 0.5; }

  /** Cá bay từ mặt nước theo vòng cung vào 2 tay: đầu vọt lên lúc mới bật nước, hạ dần nằm ngang khớp khít lòng bàn tay. */
  soar(fly) {
    this.fish.visible = !!this.f && fly > 0 && fly < 1;
    if (!this.fish.visible) return;
    const ready = fly >= PUT ? ease((fly - PUT) / (1 - PUT)) : 0;
    const landY = this.level - 1.2 * (1 - ready);
    const a = this.spot, b = this.at(AXIS, landY, 0.52), u = 1 - fly;
    // vòng cung cao mượt qua đỉnh trên đầu Kael rồi đáp thẳng xuống ngang ngực
    const my = 2 * (Math.max(a.y, b.y) + 1.25) - (a.y + b.y) / 2;
    this.fish.position = new Vector3(mix(a.x, b.x, fly), a.y * u * u + 2 * my * u * fly + b.y * fly * fly, mix(a.z + 0.1, b.z, fly));
    drawFish(this.air, this.f, this.t * this.rate, { k: this.f.trash ? 0 : 0.72 + 0.28 * Math.sin(this.t * 16) });
    const c = this.leap;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 128, 128);
    // giọt nước rơi dọc theo đuôi cá lúc bay trên không
    if (!this.f.trash) {
      c.fillStyle = '#d8f7f6';
      for (let i = 0; i < 6; i++) {
        const lag = (i + 1) * 0.14;
        const dx = (i % 2 ? 1 : -1) * (4 + i * 2) + 2 * Math.sin(this.t * 18 + i);
        const dy = 10 + i * 5 * (0.6 + 0.4 * Math.sin(this.clock * 12 + i));
        c.fillRect(Math.round(64 + dx), Math.round(64 + dy * lag * 3), 2, 2);
      }
    }
    c.translate(64, 64);
    // miệng cá: gần tới tay (fly >= 0.88) xoay êm về nằm ngang tuyệt đối để không giật khung khi chạm 2 tay!
    const up = UPRIGHT.has(this.f.id), size = bounds(this.f), r = (size ? (up ? size.hh : size.hw) : 0) * this.fish.pixel_size * 0.9;
    const flatK = ease(Math.max(0, (fly - 0.35) / 0.55));
    const wag = 0.28 * Math.sin(this.t * 15) * (1 - flatK);
    const spin = (up ? 0 : Math.PI / 2) * (1 - flatK) + wag, g = spin + (up ? Math.PI / 2 : 0);
    c.rotate(spin);
    this.mouth = new Vector3(this.fish.position.x - r * Math.cos(g), this.fish.position.y + r * Math.sin(g), this.fish.position.z);
    c.drawImage(this.air.canvas, -STAGE.w / 2, -STAGE.h / 2);
    this.fish.texture.t.needsUpdate = true;
  }

  /** Dây câu và phao: phao bay ra, nổi trên nước, rung nhử / chìm khi cá cắn, căng thẳng khi kéo, theo cá khi giật lên. */
  string(phase, fly, pull, bite = null) {
    const rod = !(this.f && fly >= PUT), s = this.spot, tip = this.end(...this.tip);
    this.cord.visible = rod;
    let end = s, sag = 0, float = false;
    if (this.f) end = fly > 0 ? this.mouth : s;
    else if (phase === WAIT || phase === BITE) {
      const nib = bite?.nib ?? 0, sub = bite?.sub ?? 0;
      const k = Math.min(1, Math.max(0, (this.t - THROW * 0.8) / (DROP - THROW * 0.8)));
      float = true;
      sag = phase === BITE ? 0.015 : Math.max(0.05, 0.3 * k - nib * 0.14);
      if (k >= 1 && !this.wetted) { this.wetted = true; this.plop(0.35, 1); }
      const dip = phase === BITE
        ? 0.18 + 0.06 * Math.sin(this.clock * 18)
        : 0.02 * Math.sin(this.clock * 3) + sub * 0.14 + nib * 0.045;
      end = new Vector3(mix(tip.x, s.x, k), mix(tip.y - 0.25, s.y + 0.08 - dip, k) + 0.7 * bump(k), mix(tip.z, s.z, k));
      if (phase === WAIT && k >= 1 && nib > 0.75 && this.age > 0.35) this.plop(0.28, 0);
      if (phase === BITE && this.age > 0.45) this.plop(0.55, 0);
    } else if (phase === REEL) {
      end = new Vector3(s.x + 0.22 * pull + 0.05 * Math.sin(this.clock * 13), s.y - 0.05, s.z);
      if (this.age > 0.55) this.plop(0.4 + 0.2 * Math.abs(pull));
    } else { // hụt: phao lủng lẳng ở đầu cần
      float = true;
      end = new Vector3(tip.x + 0.18 * Math.sin(this.clock * 5), tip.y - 0.75, tip.z);
    }
    this.float.visible = rod && float;
    this.float.position = end;
    const a = this.cord.geometry.attributes.position;
    for (let i = 0; i <= 16; i++) { const k = i / 16; a.setXYZ(i, mix(tip.x, end.x, k), mix(tip.y, end.y, k) - sag * 4 * k * (1 - k), mix(tip.z, end.z, k)); }
    a.needsUpdate = true;
  }

  plop(power, pitch = 0) { this.age = 0; this.power = power; if (pitch) audio.play('audio/drip.wav', -10 + 8 * power, pitch); }
  /** Nước bắn lên quanh dây câu. */
  spray() {
    const c = this.wet, t = this.age / 0.7, w = this.power;
    this.splash.visible = t < 1;
    if (t >= 1) return;
    this.splash.position = new Vector3(this.spot.x, this.spot.y, this.spot.z + 0.05);
    c.clearRect(0, 0, 64, 48);
    for (let i = 0; i < 26 * w; i++) {
      const a = (((i * 7) % 26) / 25) * 2 - 1, v = (0.6 + ((i * 37) % 11) / 16) * w, y = 45 - 88 * v * t * (1 - t) - 4 * (1 - t), s = i % 3 ? 1 : 2;
      c.fillStyle = i % 4 ? '#cdf3f2' : '#7fc9d2';
      c.fillRect(Math.round(32 + a * 24 * (0.35 + t) * v), Math.round(y), s, s + (t < 0.4 ? 1 : 0));
    }
    c.fillStyle = '#e9ffff';
    const r = (6 + 22 * t) * (0.4 + 0.6 * w);
    for (let i = 0; i < 20; i++) c.fillRect(Math.round(32 + Math.cos((i / 20) * Math.PI * 2) * r), Math.round(44 + Math.sin((i / 20) * Math.PI * 2) * r * 0.13), 2, 1);
    this.splash.texture.t.needsUpdate = true;
  }

  // ------------------------------------------------------------ vẽ Kael
  box(x, y, w, h, col) { this.body.fillStyle = col; this.body.fillRect(x * D, y * D, w * D, h * D); }
  /** Khung đứng yên theo hướng (hàng trong anim8/kael.png); back() vẽ những gì nằm sau lưng. */
  stand(row, back) {
    const c = this.body;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 64 * D, 64 * D);
    back?.();
    c.drawImage(this.host._kael_walk_tex.t.image, 0, row * 128, 128, 128, 0, 0, 64 * D, 64 * D);
  }
  /** Một đoạn tay có viền, theo lưới điểm ảnh của Kael. */
  limb(x0, y0, x1, y1, cols) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (const ink of [true, false]) for (let i = 0; i <= n; i++) {
      const x = Math.round(mix(x0, x1, i / n)), y = Math.round(mix(y0, y1, i / n));
      if (ink) this.box(x - 2, y - 2, 5, 5, INK);
      else { this.box(x - 1, y - 1, 3, 3, cols[1]); this.box(x - 1, y - 1, 3, 1, cols[0]); this.box(x - 1, y + 1, 3, 1, cols[2]); }
    }
  }
  /** Cần câu: từ (x, y), góc nâng a (rad), cong b; trả về đầu cần. */
  rod(x, y, a, b, way) {
    const c = this.body, pts = [];
    x -= Math.cos(a) * 4 * way; y += Math.sin(a) * 4;
    for (let i = 0; i <= ROD * 2; i++) {
      const k = i / (ROD * 2), g = a - b * k * Math.sqrt(k) * 1.5;
      pts.push([x, y, k]);
      x += (Math.cos(g) * way) / 2; y -= Math.sin(g) / 2;
    }
    for (const ink of [true, false]) for (const [u, v, k] of pts) {
      const w = (k < 0.2 ? 1.5 : 1.15 - 0.55 * k) + (ink ? 0.7 : 0);
      c.fillStyle = ink ? INK : k < 0.2 ? '#4a2f22' : Math.round(k * 58) % 12 < 2 ? '#e8d08a' : k > 0.6 ? '#c9975a' : '#a06f3c';
      c.fillRect(Math.round((u + 0.5 - w / 2) * D), Math.round((v + 0.5 - w / 2) * D), Math.round(w * D), Math.round(w * D));
    }
    return pts.at(-1).slice(0, 2);
  }

  /** Đứng nghiêng cầm cần bằng hai tay. Cần là một lò xo: đổi pha thì nó tự vụt tới góc mới rồi rung lại. */
  angling(dt, phase, pull, bite = null) {
    let to = 28 + 1.5 * Math.sin(this.clock * 1.7), curve = 0.08, k = 130, damp = 15;
    if (this.f) [to, curve, k, damp] = this.t < HEAVE ? [38, 1.25, 260, 26] : [116, -0.2, 330, 24];
    else if (phase === WAIT && this.t < THROW) [to, curve, k] = [142, -0.3, 240];
    else if (phase === WAIT && this.t < DROP) [to, k, damp] = [24, 260, 20];
    else if (phase === WAIT) {
      const nib = bite?.nib ?? 0;
      if (nib > 0.01) { to -= nib * 8; curve += nib * 0.28; k = 240; damp = 18; }
    } else if (phase === BITE) [to, curve] = [15 + 4 * Math.sin(this.clock * 19), 0.72];
    else if (phase === REEL) [to, curve] = [66 + 9 * pull + 3 * Math.sin(this.clock * 9), 1.05 + 0.18 * Math.sin(this.clock * 11)];
    else [to, curve, k] = [84, 0.12, 220];
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const s = Math.min(left, 1 / 120);
      this.turn += ((to - this.angle) * k - this.turn * damp) * s; this.angle += this.turn * s;
      this.whip += ((curve - this.bend) * 260 - this.whip * 16) * s; this.bend += this.whip * s;
    }
    const w = this.way, m = (x) => (w < 0 ? x : 63 - x), a = (this.angle * Math.PI) / 180, up = Math.min(1.1, Math.max(0, (this.angle - 25) / 100));
    const lean = phase === REEL || (this.f && this.t < HEAVE) ? Math.round(Math.abs(Math.sin(this.clock * 4.5))) : 0; // ghì cần thì người nhấp nhổm
    this.stand(w < 0 ? 2 : 6);
    // xoá cánh tay đang buông thõng bên sườn, trả lại vạt áo
    for (let y = 43; y < 52; y++) for (let x = 29; x < 35; x++) this.box(m(x), y, 1, 1, y === 50 ? INK : x > 32 ? '#38241f' : (x + y) % 3 ? '#4a2d25' : '#543429');
    const near = [m(32), 42], far = [m(28), 42], g = [near[0] + w * (8 - 5 * up), 46 - 10 * up + lean], g2 = [g[0] + Math.cos(a) * 4 * w, g[1] - Math.sin(a) * 4];
    const arms = w < 0 ? [GLOVE, STEEL] : [STEEL, GLOVE];
    this.limb(...far, ...g2, arms[0]);
    this.tip = this.rod(...g, a, this.bend, w);
    this.limb(...near, near[0] + w * 2, 46 - 4 * up, arms[1]);
    this.limb(near[0] + w * 2, 46 - 4 * up, ...g, arms[1]);
    for (const [x, y] of [g2, g]) { const u = Math.round(x), v = Math.round(y); this.box(u - 1, v - 1, 3, 3, SKIN[1]); this.box(u - 1, v - 1, 3, 1, SKIN[0]); this.box(u - 1, v + 1, 3, 1, SKIN[2]); }
  }

  /** Bộ giải động học ngược 2 đốt xương (vai S -> khuỷu E -> cổ tay W) đúng tỉ lệ xương Kael, khuỷu luôn buông tự nhiên bên hông. */
  solveIK(sx, sy, wx, wy, l1, l2, bend) {
    const dx = wx - sx, dy = wy - sy;
    const raw = Math.hypot(dx, dy) || 1e-4;
    const d = Math.min(l1 + l2 - 0.12, Math.max(Math.abs(l1 - l2) + 0.12, raw));
    const ux = dx / raw, uy = dy / raw;
    const cosA = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const along = l1 * cosA;
    const perp = l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)) * bend * 0.85;
    // hướng khuỷu ra ngoài sườn và hạ tự nhiên xuống ngang thắt lưng thay vì chống nạnh cao
    const ex = sx + ux * along - uy * perp;
    const ey = Math.max(sy + 3.1, sy + uy * along + ux * perp * 0.35 + 1.0);
    return [ex, ey];
  }

  /** Vẽ một đốt xương ở đúng độ phân giải 128x128 (H = D/2) với viền mực mảnh khớp anim8/kael.png. */
  bone(x0, y0, x1, y1, r0, r1, cols, cuff = false) {
    const c = this.body, H = D / 2;
    const minX = Math.max(0, Math.floor((Math.min(x0, x1) - Math.max(r0, r1) - 1) * 2));
    const maxX = Math.min(127, Math.ceil((Math.max(x0, x1) + Math.max(r0, r1) + 1) * 2));
    const minY = Math.max(0, Math.floor((Math.min(y0, y1) - Math.max(r0, r1) - 1) * 2));
    const maxY = Math.min(127, Math.ceil((Math.max(y0, y1) + Math.max(r0, r1) + 1) * 2));
    const vx = x1 - x0, vy = y1 - y0, len2 = vx * vx + vy * vy || 1e-6;
    const pts = [];
    const inside = (px, py, pad) => {
      const t = Math.min(1, Math.max(0, ((px - x0) * vx + (py - y0) * vy) / len2));
      const cx = x0 + vx * t, cy = y0 + vy * t;
      const r = r0 + (r1 - r0) * t + pad;
      return [Math.hypot(px - cx, py - cy) <= r, t, px - cx, py - cy, r];
    };
    for (let gy = minY; gy <= maxY; gy++) for (let gx = minX; gx <= maxX; gx++) {
      const px = gx / 2 + 0.25, py = gy / 2 + 0.25;
      const [hit, t, ox, oy, r] = inside(px, py, 0);
      if (hit) {
        const s = (ox * -0.45 + oy * -0.85) / Math.max(0.2, r);
        const pal = cuff && t > 0.72 && t < 0.88 ? ['#d7bc8e', '#b49468', '#7c6244'] : cols;
        pts.push([gx, gy, s > 0.35 ? pal[0] : s > -0.35 ? pal[1] : pal[2]]);
      } else if (inside(px, py, 0.52)[0]) {
        pts.push([gx, gy, '#221515']);
      }
    }
    for (const [gx, gy, col] of pts) {
      c.fillStyle = col;
      c.fillRect(gx * H, gy * H, H, H);
    }
  }

  /** Vẽ bàn tay khum nâng bụng cá ở đúng độ phân giải 128x128 (ngón tay cong ôm thân, ngón cái tì hông). */
  cuppedHand(wx, wy, side, open) {
    const c = this.body, H = D / 2;
    const ox = Math.round(wx * 2), oy = Math.round(wy * 2);
    const rows = open
      ? [
        '...####...',
        '..#HHM#...',
        '.#HHMMS#..',
        '.#HMSSS#..',
        '..#SSS#...',
        '...###....',
      ]
      : [
        '..######..',
        '.#HHMHM#..',
        '#HMMSMS#..',
        '#HSMMSM#..',
        '.#SSSS#...',
        '..####....',
      ];
    const pal = { '#': '#221515', H: '#f2bb8e', M: '#d6976c', S: '#9c603e' };
    rows.forEach((line, ry) => {
      for (let rx = 0; rx < line.length; rx++) {
        const ch = line[side < 0 ? rx : line.length - 1 - rx];
        if (ch === '.') continue;
        c.fillStyle = pal[ch];
        c.fillRect((ox - 4 + rx) * H, (oy - 3 + ry) * H, H, H);
      }
    });
  }

  /** Kael nhìn thẳng, cần gác sau lưng; khung xương 2 đốt IK từ vai thật (26.5/36.5, 39.6) ôm bụng cá tự nhiên không che mặt, không lòi 4 tay. */
  cradle(hold) {
    const c = this.body, H = D / 2;
    const axis = 31.5; // tâm thật của mặt & thân Kael trong anim8/kael.png row 0
    const waistY = 47.4; // tầm bụng/thắt lưng: giữ rõ mắt, mũi, miệng & râu Kael kể cả lúc cá giãy
    const isWait = hold < 0;
    const flyNow = this.f ? Math.min(1, Math.max(0, (this.t - HEAVE) / (FLY - HEAVE))) : 1;
    const readyK = isWait ? ease(Math.max(0, (flyNow - PUT) / (1 - PUT))) : 1;
    const recoil = !isWait && hold < 0.36 ? Math.sin((hold / 0.36) * Math.PI) * 1.6 * Math.exp(-hold * 2.6) : 0;
    const x = KICKS.map((k) => (hold - k) / KICK);
    const kick = isWait ? 0 : Math.max(...x.map(bump));
    const side = isWait ? 0 : bump(x[0]) - bump(x[1]);
    const liftProud = !isWait ? ease(Math.max(0, (hold - 1.25) / 0.35)) * 1.1 : 0;
    const bodyDip = Math.round((recoil * 0.4 + kick * 0.25) * 2) / 2;

    // 1) Thân gốc nguyên vẹn từ anim8/kael.png (giữ nguyên áo choàng xanh rêu, giáp da, thắt lưng, đầu & chân!)
    this.stand(0, () => this.rod(26, 52 + bodyDip, 0.95, 0.05, 1));

    // 2) Chép dải vải áo choàng & vạt da ngay sát bên trong lên đúng vị trí 2 cẳng tay cũ đang buông xuống (không tạo mảng màu phẳng, không hở lỗ!)
    const src = this.host._kael_walk_tex.t.image;
    c.drawImage(src, 55, 86, 6, 15, 48 * H, 86 * H, 6 * H, 15 * H); // bên trái màn hình (tay phải cũ x=24..27, y=43..50.5)
    c.drawImage(src, 66, 86, 7, 15, 72 * H, 86 * H, 7 * H, 15 * H); // bên phải màn hình (tay trái cũ x=36..39.5, y=43..50.5)
    // Giữ lại đúng đường viền áo choàng bên ngoài
    c.drawImage(src, 46, 86, 2, 16, 46 * H, 86 * H, 2 * H, 16 * H);
    c.drawImage(src, 78, 86, 3, 16, 78 * H, 86 * H, 3 * H, 16 * H);

    // 3) Khung xương 2 đốt IK từ đúng ổ vai thật của anim8/kael.png
    const sway = side * 0.9;
    const fishHalf = Math.min(7.8, Math.max(4.4, (this.grip ?? 6.5) * 0.82));
    const fishCy = waistY - 1.6 + recoil - liftProud - kick * 1.6 + bodyDip * 0.3;
    const fishTilt = isWait ? 0 : this.f.trash ? 0 : side * 0.2;
    const bellyOff = Math.min(4.4, Math.max(2.4, this.half * 0.52));
    const reachUp = isWait ? -1.0 * (0.4 + 0.6 * readyK) : 0;

    // Đích cổ tay trái/phải bám đúng theo đường cong bụng cá (khi cá nghiêng giãy, 2 tay nâng/hạ theo!)
    const wrists = [-1, 1].map((d) => {
      const span = fishHalf + (isWait ? (1 - readyK) * 1.1 + 0.4 : 0);
      const localX = d * span;
      const localY = bellyOff + reachUp;
      if (isWait) return [d, axis + localX, waistY + 0.4 + reachUp];
      const cs = Math.cos(fishTilt), sn = Math.sin(fishTilt);
      return [d, axis + sway + localX * cs - localY * sn, fishCy + localX * sn + localY * cs];
    });

    // Chiều dài xương chuẩn theo tay thật Kael (vai y=39.6 -> khuỷu y~44 -> cổ tay y~47..48)
    const L1 = 4.4, L2 = 4.6;
    const arms = wrists.map(([d, wx, wy]) => {
      const sx = d < 0 ? 26.5 : 36.5;
      const sy = 39.6 + bodyDip * 0.3;
      const [ex, ey] = this.solveIK(sx, sy, wx, wy, L1, L2, d < 0 ? 1 : -1);
      return { d, sx, sy, ex, ey, wx, wy };
    });

    // Vẽ bắp tay & cẳng tay (ở phía sau cá) trước để bàn tay ôm phía trước bụng cá đúng chiều sâu!
    for (const a of arms) {
      const upCols = a.d < 0 ? ['#744d38', '#563727', '#3a241a'] : ['#6a605d', '#4f4645', '#342c2d'];
      const lowCols = a.d < 0 ? ['#8b5a3d', '#68412b', '#44281b'] : ['#9c9492', '#706867', '#484041'];
      this.bone(a.sx, a.sy, a.ex, a.ey, 1.38, 1.18, upCols, false);
      this.bone(a.ex, a.ey, a.wx, a.wy, 1.22, 1.0, lowCols, true);
    }

    // Dán lại miếng giáp vai thép (bên phải màn hình) đè lên ổ vai S_R cho ăn khớp liền mạch
    c.drawImage(src, 70, 74, 10, 8, 35 * D, 37 * D, 5 * D, 4 * D);

    // 4) Vẽ con cá ở giữa lồng tay (thấp ngang bụng/ngực dưới, giữ rõ mặt Kael!)
    if (!isWait) {
      const w = STAGE.w * this.m, h = STAGE.h * this.m;
      drawFish(this.air, this.f, this.t * this.rate, { k: this.f.trash ? 0 : REST + (1 - REST) * kick });
      c.save();
      c.translate((axis + sway) * D, Math.round(fishCy * D));
      c.rotate(fishTilt);
      c.drawImage(this.air.canvas, -w / 2, -h / 2, w, h);
      c.restore();
      if (!this.f.trash) this.drops(hold, fishCy);
      if (hold > 1.32 && hold < 1.82) {
        const gt = Math.sin(((hold - 1.32) / 0.5) * Math.PI);
        const gx = (axis + sway + fishHalf * 0.55) * D;
        const gy = (fishCy - 5) * D;
        const r = Math.round(gt * 4.5 * D);
        c.fillStyle = `rgba(255,244,185,${(gt * 0.92).toFixed(2)})`;
        c.fillRect(gx - r, gy - 2, r * 2, 4);
        c.fillRect(gx - 2, gy - r, 4, r * 2);
      }
    }

    // 5) Hai bàn tay khum nâng đỡ ngay dưới bụng cá (vẽ đè nhẹ lên viền bụng cá cho cảm giác thật!)
    for (const a of arms) {
      this.cuppedHand(a.wx, a.wy, a.d, isWait);
    }
    void H;
  }

  /** Vòng nước tung toé lúc cá đáp vào 2 tay + giọt nước văng ở mỗi cái giãy. */
  drops(hold, fy = this.level) {
    const c = this.body;
    // Nước bắn ngay khoảnh khắc bắt dính cá (hold = 0..0.38s)
    if (hold >= 0 && hold < 0.38) {
      const ct = hold / 0.38;
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI + (i / 11) * Math.PI;
        const spd = 6 + (i % 3) * 3.5;
        const px = AXIS + Math.cos(ang) * (this.grip + spd * ct);
        const py = fy + Math.sin(ang) * (2 + spd * ct) + 9 * ct * ct;
        c.fillStyle = i % 2 ? '#e7ffff' : '#8dd7e0';
        c.fillRect(Math.round(px * D), Math.round(py * D), Math.round(D * (1 - ct * 0.45)), Math.round(D * (1 - ct * 0.45)));
      }
    }
    // Giọt nước ở 2 cú giãy đuôi cá
    KICKS.forEach((k, n) => {
      const t = (hold - k - 0.06) / 0.48;
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < 10; i++) {
        const a = (((i * 5 + n * 3) % 10) / 9) * 2 - 1, v = 0.7 + ((i * 7) % 5) / 8;
        c.fillStyle = i % 3 ? '#d8f7f6' : '#8fd3dc';
        c.fillRect(Math.round((AXIS + a * (8 + 18 * t * v)) * D), Math.round((fy - 3 - 32 * v * t * (0.72 - t)) * D), D * 0.85, D * 0.85);
      }
    });
  }
}
