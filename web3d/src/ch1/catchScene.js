// Lúc kéo được cá: món vừa câu vọt khỏi mặt nước, rơi vào giữa hai tay Kael. Kael đỡ bằng cả hai tay và nó giãy hai cái.
import { ImageTexture, Sprite3D, Vector2, Vector3 } from './gd.js';
import * as audio from '../engine/audio.js';
import { STAGE, bounds, drawFish, haste } from './fishMotion.js';

const D = 6;                       // mỗi điểm ảnh của Kael chia thành D x D, đủ mịn để đặt hình cá vào
const PX = 0.035, FLY = 0.75;      // cỡ điểm ảnh của Kael (m); giây cá bay
const KICKS = [0.3, 1], KICK = 0.55, REST = 0.3, HOLD = 1.85; // hai cái giãy, độ dài mỗi cái, độ quẫy lúc nghỉ, giây trước khi hiện thẻ
const HANDS = 48, AXIS = 32;       // hàng của lòng bàn tay và trục thân trong khung 64 x 64
const ZOOM = 0.52, SIDE = 0.95;    // camera tiến lại gần và nhích sang phải để Kael đứng bên trái thẻ
const INK = '#2d1b1c', SKIN = ['#eeb085', '#d3966c', '#a5663f'], GLOVE = ['#7d523b', '#603d2d', '#3e2821'], STEEL = ['#8f8785', '#675e5b', '#443a39'];

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
const ease = (x) => x * x * (3 - 2 * x);
const bump = (x) => (x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0);

export class CatchScene {
  on = false; held = false; done = false;
  t = 0; near = 0;                 // near: 0 camera như cũ, 1 đã lại gần

  constructor(host) {
    this.host = host;
    this.body = canvas(64 * D, 64 * D);
    this.air = canvas(STAGE.w, STAGE.h);
    this.leap = canvas(128, 128);  // cá lộn vòng trên không: xoay trong khung vẽ để ánh sáng không đổi theo
    this.wet = canvas(64, 48);
    this.tex = ImageTexture.from_canvas(this.body.canvas);
    this.fish = new Sprite3D();
    this.splash = new Sprite3D();
    Object.assign(this.fish, { texture: ImageTexture.from_canvas(this.leap.canvas), shaded: true, alpha_cut: 1, visible: false, render_priority: 4 });
    Object.assign(this.splash, { texture: ImageTexture.from_canvas(this.wet.canvas), pixel_size: PX, offset: new Vector2(0, 14), visible: false, render_priority: 4 });
    host.add_child(this.fish);
    host.add_child(this.splash);
  }

  begin(f) {
    const h = this.host, s = h._player_spr, p = h._player.position, w = h.water.near(p) ?? { x: p.x, y: p.y, z: p.z + 1 };
    this.end();
    this.f = f;
    this.t = 0;
    this.on = true;
    this.held = this.done = false;
    // cỡ cá trong tay theo cỡ thật của loài, nhưng không che mặt Kael
    const b = bounds(f), len = f.max ?? 25, tall = b ? b.hh * 2 : 40;
    this.m = Math.max(2, Math.min(len < 45 ? 2 : len < 110 ? 3 : 4, Math.floor((21 * D) / tall)));
    this.half = (tall * this.m) / D / 2;
    this.grip = Math.min(9, Math.max(5, Math.round((((b?.hw ?? 30) * this.m) / D) * 0.62)));
    this.rate = haste(f);
    // w là mép nước gần nhất: dịch ra xa bờ thêm một chút cho cá vọt lên từ giữa dòng
    const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1, fx = w.x + (dx / d) * 0.7, fz = w.z + (dz / d) * 0.7;
    this.from = new Vector3(fx, w.y, fz);
    this.cam ??= h._cam.position.copy();
    this.old = Object.fromEntries(['texture', 'hframes', 'vframes', 'pixel_size', 'offset', 'flip_h', 'frame'].map((k) => [k, s[k]]));
    Object.assign(s, { texture: this.tex, hframes: 1, vframes: 1, frame: 0, pixel_size: PX / D, offset: new Vector2(0, 27 * D), flip_h: false, actor: true });
    this.fish.pixel_size = (PX * this.m) / D;
    this.splash.position = new Vector3(fx, w.y, fz + 0.05);
    audio.play('audio/drip.wav', -2, 0.55);
    this.draw();
  }

  /** Trả Kael về dáng cũ; camera lùi lại dần trong update(), hoặc do trò chơi tự kéo về khi đã thôi câu. */
  end() {
    if (!this.on) return;
    this.on = this.held = this.done = false;
    this.fish.visible = this.splash.visible = false;
    Object.assign(this.host._player_spr, this.old, { actor: false });
  }

  update(dt) {
    const h = this.host;
    if (this.on) {
      this.t += dt;
      if (!this.held && this.t >= FLY) { this.held = true; audio.play('audio/drip.wav', -4, 0.8); }
      this.done = this.t >= FLY + HOLD;
      this.draw();
    }
    this.near = Math.max(0, Math.min(1, this.near + (this.on ? dt : -dt) / 0.7));
    if (!this.cam) return;
    // khung hình tính từ chỗ Kael đứng, nên đứng sát mép bản đồ cậu vẫn ở giữa vùng nét
    const e = ease(this.near), p = h._player.position, o = h._cam_offset, c = this.cam, z = 1 - ZOOM;
    h._cam.position = new Vector3(c.x + (p.x + o.x * z + SIDE - c.x) * e, c.y + (p.y + 0.45 + o.y * z - c.y) * e, c.z + (p.z + o.z * z - c.z) * e);
    if (!this.on && !this.near) this.cam = null;
  }
  /** Thôi câu: bỏ mốc camera, trò chơi tự đưa về. */
  leave() { this.end(); this.cam = null; this.near = 0; }

  /** Tâm con cá trong khung của Kael (hàng điểm ảnh, tính từ trên). */
  get level() { return HANDS + 1 - this.half * 0.5; }

  draw() {
    const fly = Math.min(1, this.t / FLY), hold = this.t - FLY, x = KICKS.map((k) => (hold - k) / KICK), kick = Math.max(...x.map(bump));
    const side = bump(x[0]) - bump(x[1]), sink = hold > 0 && hold < 0.16 ? 1 : 0, p = this.host._player.position;
    this.pose(kick, side, sink, hold);
    this.fish.visible = fly < 1;
    if (fly < 1) {
      const { x: ax, y: ay, z: az } = this.from, by = p.y + (59 - this.level) * PX, top = Math.max(ay, by) + 1.1, u = 1 - fly;
      // đường cong đi qua đỉnh cao hơn đầu Kael rồi rơi xuống tay
      const my = 2 * top - (ay + by) / 2;
      this.fish.position = new Vector3(ax * u + p.x * fly, ay * u * u + 2 * my * u * fly + by * fly * fly, (az + 0.1) * u + (p.z + 0.55) * fly);
      drawFish(this.air, this.f, this.t * this.rate, { k: this.f.trash ? 0 : 1 });
      const c = this.leap;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, 128, 128);
      c.translate(64, 64);
      c.rotate((ax < p.x ? 1 : -1) * Math.PI * 2 * ease(fly));
      c.drawImage(this.air.canvas, -STAGE.w / 2, -STAGE.h / 2);
      this.fish.texture.t.needsUpdate = true;
    }
    this.spray();
  }

  /** Nước bắn lên ở chỗ cá vọt ra. */
  spray() {
    const c = this.wet, t = this.t / 0.7;
    this.splash.visible = t < 1;
    if (t >= 1) return;
    c.clearRect(0, 0, 64, 48);
    for (let i = 0; i < 26; i++) {
      const a = (i / 25) * 2 - 1, v = 0.6 + ((i * 37) % 11) / 16, y = 45 - 88 * v * t * (1 - t) - 4 * (1 - t), s = i % 3 ? 1 : 2;
      c.fillStyle = i % 4 ? '#cdf3f2' : '#7fc9d2';
      c.fillRect(Math.round(32 + a * 24 * (0.35 + t) * v), Math.round(y), s, s + (t < 0.4 ? 1 : 0));
    }
    c.fillStyle = '#e9ffff';
    const r = 6 + 22 * t;
    for (let i = 0; i < 20; i++) c.fillRect(Math.round(32 + Math.cos((i / 20) * Math.PI * 2) * r), Math.round(44 + Math.sin((i / 20) * Math.PI * 2) * r * 0.13), 2, 1);
    this.splash.texture.t.needsUpdate = true;
  }

  /** Kael nhìn thẳng, hai tay chìa ra đỡ; con cá nằm giữa cẳng tay và các ngón tay. */
  pose(kick, side, sink, hold) {
    const c = this.body, img = this.host._kael_walk_tex.t.image, box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * D, y * D, w * D, h * D); };
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 64 * D, 64 * D);
    c.drawImage(img, 0, 0, 64, 64, 0, 0, 64 * D, 64 * D);
    // xoá hai cẳng tay buông thõng, giữ vai và bắp tay
    c.clearRect(21 * D, 46 * D, 4 * D, 6 * D);
    c.clearRect(39 * D, 46 * D, 5 * D, 7 * D);
    const y = HANDS + sink, sway = Math.round(side), g = this.grip;
    for (const [d, sleeve] of [[-1, GLOVE], [1, STEEL]]) {
      const hx = AXIS + d * g + sway, ex = AXIS + d * 8;
      // cẳng tay gập từ khuỷu vào bàn tay
      for (const [w, cols] of [[2, [INK, INK, INK]], [1, sleeve]]) for (let i = 0; i <= 4; i++) {
        const x = Math.round(ex + ((hx - ex) * i) / 4), yy = Math.round(45 + ((y - 45) * i) / 4);
        if (w === 2) box(x - 2, yy - 1, 5, 5, cols[0]); else { box(x - 1, yy, 3, 3, cols[1]); box(x - 1, yy, 3, 1, cols[0]); box(x + (d < 0 ? 1 : -1), yy + 2, 1, 1, cols[2]); }
      }
    }
    if (hold >= 0) {
      const lift = kick * 3.2, tilt = side * 0.22, w = STAGE.w * this.m, h = STAGE.h * this.m;
      drawFish(this.air, this.f, this.t * this.rate, { k: this.f.trash ? 0 : REST + (1 - REST) * kick });
      c.save();
      c.translate((AXIS + 0.5 + sway) * D, Math.round((this.level + sink - lift) * D));
      c.rotate(this.f.trash ? 0 : tilt);
      c.drawImage(this.air.canvas, -w / 2, -h / 2, w, h);
      c.restore();
      if (!this.f.trash) this.drops(hold);
    }
    // lòng bàn tay và ngón tay ở trước con cá
    for (const d of [-1, 1]) {
      const x = AXIS + d * g + sway;
      box(x - 2, y, 5, 3, INK);
      box(x - 1, y - 1, 3, 3, SKIN[1]);
      box(x - 1, y - 1, 3, 1, SKIN[0]);
      box(x - 1, y + 1, 3, 1, SKIN[2]);
      // kẽ ngón tay và ngón cái tì vào thân cá
      c.fillStyle = SKIN[2];
      for (const q of [-0.1, 0.9]) c.fillRect((x + q) * D, (y - 1) * D, D * 0.35, D * 1.6);
      box(x - d * 2, y - 1, 1, 1, SKIN[1]);
    }
    this.tex.t.needsUpdate = true;
  }

  /** Giọt nước văng ra ở mỗi cái giãy. */
  drops(hold) {
    const c = this.body;
    KICKS.forEach((k, n) => {
      const t = (hold - k - 0.08) / 0.5;
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < 9; i++) {
        const a = (((i * 5 + n * 3) % 9) / 8) * 2 - 1, v = 0.7 + ((i * 7) % 5) / 8;
        c.fillStyle = i % 3 ? '#d8f7f6' : '#8fd3dc';
        c.fillRect(Math.round((AXIS + a * (8 + 16 * t * v)) * D), Math.round((this.level - 3 - 34 * v * t * (0.75 - t)) * D), D * 0.8, D * 0.8);
      }
    });
  }
}
