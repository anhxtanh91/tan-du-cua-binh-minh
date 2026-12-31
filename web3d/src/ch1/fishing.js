import {
  $consts, $fmt, $in, $int, $t, CanvasLayer, Control, Input, InputEventKey, InputEventMouseButton,
  KEY_ENTER, KEY_ESCAPE, KEY_F, KEY_SPACE, KEY_X, MOUSE_BUTTON_LEFT, RandomNumberGenerator, clampf, move_toward,
  randf_range, Color, Rect2, Vector2, fposmod,
} from './gd.js';
import { RARITY, TONE, bite, cm, keep, sizeOf } from './fishData.js';
import { STAGE, drawFish } from './fishMotion.js';
import { SaveManager } from './saveManager.js';
import * as audio from '../engine/audio.js';
import { keyText } from '../engine/padLabels.js';

// Trong lúc câu không được để lộ món đang cắn: mọi món chung một hình cá, một màu, một cỡ vùng xanh; kéo lên rồi mới biết.
/** Nửa vùng xanh. */
const RADIUS = 32;
/** Độ khó khi kéo theo sức ghì 1..5 (bằng độ hiếm, rác thì ngẫu nhiên): tốc độ cá, tốc độ đầy thanh. */
const PACE = [0, 46, 62, 84, 108, 130], GAIN = [0, 0.172, 0.162, 0.152, 0.142, 0.132];
/** Bóng cá chung: nửa bề dày của từng cột điểm ảnh, từ mõm tới chót đuôi. */
const SHAPE = [1, 3, 4, 5, 6, 6, 7, 7, 7, 7, 6, 6, 5, 5, 4, 3, 2, 2, 3, 5, 6, 7, 5];
/** Bóng cá đen trong cảnh chờ phao (mọi loài chung 1 bóng mờ, dài ~30px, không lộ độ hiếm). */
const SIL = [1, 2, 3, 4, 4, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 2, 2, 1, 1, 2, 2, 3, 4, 5, 4, 3, 1];
const WAIT = 0, BITE = 1, REEL = 2, END = 3, HAUL = 4;
// All heights measured from the bottom of a 178px water column.
const HEIGHT = 178;

const SHIFT = 136;                  // khung kéo cá cũng vậy
const CARD = 92;                    // thẻ khoe cá lệch sang phải, chừa chỗ cho Kael đang đỡ cá

const DEPTHS = ['387780', '2c646e', '285860', '214952', '1d424e', '1c3d4b', '183743', '142f3a', '112a36'];

const mixN = (a, b, k) => a + (b - a) * k;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (x) => 1 - (1 - x) * (1 - x);
const easeIO = (x) => x * x * (3 - 2 * x);

/** Bảng màu nước theo giờ trong ngày (sáng ngọc trong, chiều hoàng hôn ấm, đêm trăng sâu). */
function waterPalette(hr) {
  if (hr >= 17 && hr < 20) {
    return { sky: '#322638', bands: ['#496272', '#355062', '#263f52', '#1d3244', '#162738', '#111d2c'], glint: '#ffca8c', foam: '#ffe3bd', weed: '#122126', deep: '#0c1622' };
  }
  if (hr >= 20 || hr < 5.5) {
    return { sky: '#0f1628', bands: ['#1e3950', '#182f44', '#132639', '#0f1e2f', '#0b1624', '#08111c'], glint: '#b4d6ff', foam: '#d0e8ff', weed: '#08131d', deep: '#060c15' };
  }
  return { sky: '#203d48', bands: ['#3b8590', '#2e717e', '#235e6d', '#1c4d5b', '#153d4a', '#102f3b'], glint: '#c6f6ee', foam: '#effef9', weed: '#0f2b31', deep: '#0b1f27' };
}

export class Fishing extends CanvasLayer {
  place = '';
  spot = 'l';                      // mã chỗ câu, xem PLACES trong fishData.js
  sky = () => 'clear';             // thời tiết và giờ hiện tại, scenes/chapter1.js gắn vào
  hour = () => 12;
  phase = WAIT;
  timer = 0;
  clock = 0;
  marker = 0;
  target = 0;
  progress = 0.3;
  speed = 0;
  fish_speed = 0;
  aim = 0;
  change = 0;
  prey = null;                     // món đang cắn câu
  might = 1;                       // sức ghì 1..5, xem PACE
  got = null;                      // món vừa kéo lên: {f, size, first, best}
  stage = null;                    // cảnh Kael đỡ cá (catchScene.js), scenes/chapter1.js gắn vào
  rng = new RandomNumberGenerator();
  message = '';
  panel = new Control();

  // Trạng thái cutscene phao nổi & bóng cá rỉa mồi -> đớp thật
  waitT = 0;
  biteT = 0;
  side = 1;                        // -1: bóng cá bơi từ trái vào, +1: từ phải vào
  idleEnd = 0.9;
  approachEnd = 2.0;
  nibbles = [];                    // mảng { t, dur, power } của các cú đớp nhử
  biteAt = 4.6;
  curNib = -1;
  bobY = 0; bobVy = 0; bobTilt = 0; bobVtilt = 0;
  shakeT = 0;
  ripples = [];                    // vòng sóng trên mặt nước: { x, y, r, maxR, life, age, col }
  droplets = [];                   // giọt nước văng: { x, y, vx, vy, age, life, sz, col }
  bubbles = [];                    // bọt khí sủi lên khi cá kéo phao chìm: { x, y, vy, age, life, r }
  fishPos = { x: 0, y: 0, ang: 0, show: false, wag: 1, dive: 0 };
  submerge = 0;                    // 0 nổi bình thường -> 1 chìm sâu (đồng bộ sang 3D catchScene.js)
  nibPulse = 0;                    // xung rung ngắn mỗi cú đớp nhử (đồng bộ cần 3D)

  constructor() {
    super();
    this.process_mode = 3; // chạy cả khi thế giới tạm dừng
    this.add_child(this.panel);
    this.panel.draw.connect(() => this.paint());
    this.hide();
  }

  rect(x, y, w, h, c) { this.panel.draw_rect(new Rect2(x, y, w, h), new Color(c)); }
  caption(txt, y, size, c) { this.panel.draw_string(null, new Vector2(40, y), keyText(txt), 1, 400, size, new Color(c)); }

  spawnRipple(x, y, maxR, life = 0.95, col = '#c8f8f0') {
    this.ripples.push({ x, y, r: 2, maxR, life, age: 0, col });
  }
  spawnDrops(x, y, n, power, col = '#eafef9') {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.14 + 0.72 * (i / Math.max(1, n - 1))) + (this.rng.randf() - 0.5) * 0.25;
      const spd = (26 + this.rng.randf() * 34) * power;
      this.droplets.push({ x: x + (this.rng.randf() - 0.5) * 4, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 0.36 + this.rng.randf() * 0.24, sz: i % 3 === 0 ? 2 : 1, col: i % 4 === 0 ? '#9be1e6' : col });
    }
  }
  spawnBubbles(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.bubbles.push({ x: x + (this.rng.randf() - 0.5) * 14, y: y + this.rng.randf() * 8, vy: -14 - this.rng.randf() * 20, age: 0, life: 0.45 + this.rng.randf() * 0.4, r: i % 3 === 0 ? 2 : 1 });
    }
  }

  /** Vẽ vòng sóng hình elip dạng pixel rời nét chuẩn HD-2D. */
  drawPixelRipple(cx, cy, rx, ry, alpha, col) {
    const c = this.panel._cx;
    if (alpha <= 0.04) return;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = col;
    const steps = Math.max(12, Math.round(rx * 1.6));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      // chừa vài khe sóng mảnh cho cảm giác nước lung linh tự nhiên
      if ((i + Math.round(this.clock * 8)) % 7 === 0) continue;
      const px = Math.round(cx + Math.cos(a) * rx);
      const py = Math.round(cy + Math.sin(a) * ry);
      c.fillRect(px, py, i % 3 === 0 ? 2 : 1, 1);
    }
    c.restore();
  }

  /** Vẽ bóng cá đen mềm uốn lượn dưới nước (hướng ang rad; tail wag theo t). */
  drawBlackFishShadow(fx, fy, ang, t, wagK, alpha) {
    const c = this.panel._cx;
    if (alpha <= 0.02) return;
    c.save();
    c.translate(Math.round(fx), Math.round(fy));
    c.rotate(ang);
    c.imageSmoothingEnabled = false;
    const len = SIL.length;
    const x0 = -Math.round(len * 0.25); // tâm gần đầu cá để mõm chạm đúng phao khi xoay

    // Lớp mờ xanh sẫm bao quanh tạo độ sâu dưới mặt nước
    c.globalAlpha = alpha * 0.36;
    c.fillStyle = '#0e2834';
    for (let i = 0; i < len; i++) {
      const h = SIL[i];
      const u = i / len;
      const w = Math.round(2.5 * wagK * u * Math.sqrt(u) * Math.sin(t * (7 + wagK * 6) - i * 0.26));
      c.fillRect(x0 + i - 1, w - h - 1, 2, h * 2 + 2);
    }

    // Thân bóng cá màu đen đặc + vây ngực quạt nhẹ hai bên + chẻ đuôi sắc nét
    c.globalAlpha = alpha * 0.90;
    c.fillStyle = '#050b10';
    for (let i = 0; i < len; i++) {
      const h = SIL[i];
      const u = i / len;
      const w = Math.round(2.5 * wagK * u * Math.sqrt(u) * Math.sin(t * (7 + wagK * 6) - i * 0.26));
      if (i >= len - 4 && h >= 2) {
        // chẻ đôi vây đuôi cá cho tự nhiên hơn
        const fork = i - (len - 4);
        c.fillRect(x0 + i, w - h, 1, Math.max(1, h - fork));
        c.fillRect(x0 + i, w + fork, 1, Math.max(1, h - fork));
      } else {
        c.fillRect(x0 + i, w - h, 1, h * 2);
      }
    }
    // Hai vây ngực quạt nhẹ
    const fin = Math.round(Math.sin(t * 6.5) * 1.1);
    c.fillRect(x0 + 6, -6 + fin, 4, 2);
    c.fillRect(x0 + 7, -7 + fin, 2, 1);
    c.fillRect(x0 + 6, 4 - fin, 4, 2);
    c.fillRect(x0 + 7, 6 - fin, 2, 1);

    // Ánh lờ mờ trên sống lưng cá gần mặt nước (tạo cảm giác 3D sống động mà vẫn hoàn toàn là bóng đen)
    c.globalAlpha = alpha * 0.28;
    c.fillStyle = '#2d5c6c';
    for (let i = 3; i < 13; i++) {
      const u = i / len;
      const w = Math.round(2.5 * wagK * u * Math.sqrt(u) * Math.sin(t * (7 + wagK * 6) - i * 0.26));
      c.fillRect(x0 + i, w - 2, 1, 2);
    }
    c.restore();
  }

  /** Vẽ phao câu gỗ sơn đỏ/kem bo tròn nhiều sắc độ kèm vòng đồng & ánh bóng mặt nước. */
  drawBobber(bx, by, tilt, isBite) {
    const c = this.panel._cx;
    c.save();
    c.translate(Math.round(bx), Math.round(by));
    c.rotate(tilt);
    c.imageSmoothingEnabled = false;
    // Que ăng-ten phao trên đỉnh
    c.fillStyle = '#241512'; c.fillRect(-1, -13, 3, 5);
    c.fillStyle = isBite ? '#ffef85' : '#ff6a46'; c.fillRect(0, -13, 1, 4);
    c.fillStyle = '#ffe59c'; c.fillRect(0, -12, 1, 1);
    // Viền ngoài bo tròn dạng quả trám / hình cầu pixel
    c.fillStyle = '#1b1111';
    c.fillRect(-2, -9, 5, 13);
    c.fillRect(-3, -8, 7, 11);
    c.fillRect(-4, -6, 9, 7);
    // Nửa trên sơn đỏ bóng
    c.fillStyle = '#c4322b';
    c.fillRect(-2, -8, 5, 6);
    c.fillRect(-3, -6, 7, 4);
    c.fillStyle = '#f25c3f';
    c.fillRect(-2, -7, 4, 5);
    c.fillRect(-3, -5, 5, 3);
    c.fillStyle = '#ffab91'; c.fillRect(-2, -6, 2, 2);
    c.fillStyle = '#fff3e8'; c.fillRect(-2, -6, 1, 1);
    // Vòng đồng thau giữa thân phao
    c.fillStyle = '#734b21'; c.fillRect(-4, -2, 9, 1);
    c.fillStyle = '#e5be67'; c.fillRect(-3, -2, 7, 1);
    // Nửa dưới sơn kem / ngà
    c.fillStyle = '#c8ba94';
    c.fillRect(-3, -1, 7, 3);
    c.fillRect(-2, 2, 5, 2);
    c.fillStyle = '#fff5cf';
    c.fillRect(-2, -1, 4, 3);
    c.fillRect(-1, 2, 3, 1);
    // Chì nhỏ & móc dưới bụng phao
    c.fillStyle = '#334850'; c.fillRect(0, 4, 1, 2);
    c.restore();
  }

  /** Lá súng bo tròn, hoa sen nhỏ, cỏ rong & bụi lau hai bên khung hồ chuẩn Octopath II. */
  drawPondFraming(wx, wy, ww, wh, t, pal) {
    const c = this.panel._cx;
    // Bụi lá súng tròn pixel (elliptical, có khuyết chữ V & bóng đổ mềm dưới nước)
    const pad = (px, py, rx, ry, notchSide, flower) => {
      const bob = Math.round(Math.sin(t * 1.6 + px * 0.1) * 0.6);
      const cy = py + bob;
      // Bóng nước dưới lá
      c.globalAlpha = 0.28;
      c.fillStyle = pal.deep;
      for (let dy = -ry; dy <= ry; dy++) {
        const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
        c.fillRect(px - span, cy + dy + 2, span * 2, 1);
      }
      c.globalAlpha = 1;
      // Thân lá nhiều sắc độ xanh rêu
      for (let dy = -ry; dy <= ry; dy++) {
        const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
        for (let dx = -span; dx <= span; dx++) {
          // Khuyết chữ V đặc trưng của lá súng
          if (notchSide > 0 && dx > 1 && Math.abs(dy) <= (dx - 1) * 0.45) continue;
          if (notchSide < 0 && dx < -1 && Math.abs(dy) <= (-dx - 1) * 0.45) continue;
          const edge = Math.abs(dx) >= span - 1 || Math.abs(dy) === ry;
          const hi = dy < 0 && dx < 1 && dx > -span + 2;
          c.fillStyle = edge ? '#12332a' : hi ? '#438a62' : '#245d46';
          c.fillRect(px + dx, cy + dy, 1, 1);
        }
      }
      // Gân lá tinh tế
      c.fillStyle = '#327053';
      c.fillRect(px - 2 * notchSide, cy, 3, 1);
      c.fillRect(px, cy - 1, 1, 2);
      // Búp hoa sen hồng kem nhỏ (nếu có)
      if (flower) {
        c.fillStyle = '#5c263b'; c.fillRect(px - 3, cy - 5, 5, 3);
        c.fillStyle = '#e895a8'; c.fillRect(px - 2, cy - 5, 3, 3);
        c.fillStyle = '#ffdde3'; c.fillRect(px - 1, cy - 6, 1, 2);
        c.fillStyle = '#ffe588'; c.fillRect(px - 1, cy - 4, 1, 1);
      }
    };
    pad(wx + 22, wy + 13, 11, 4, 1, true);
    pad(wx + 40, wy + 9, 6, 2, -1, false);
    pad(wx + ww - 22, wy + 14, 10, 4, -1, false);
    // Cỏ rong mờ đáy nước lay theo dòng chảy
    c.fillStyle = pal.weed;
    for (let i = 0; i < 6; i++) {
      const rx = wx + 16 + i * 36 + (i % 2 ? 9 : -4);
      const sway = Math.sin(t * 1.4 + i * 1.3) * 2.5;
      const tall = 15 + (i % 3) * 6;
      for (let h = 0; h < tall; h++) {
        const w = h < 5 ? 2 : 1;
        c.fillRect(Math.round(rx + sway * (h / 18)), wy + wh - 1 - h, w, 1);
      }
    }
    // Bụi cỏ bờ nước vươn lên từ góc trên trái & phải (gốc neo sát viền trên, tự nhiên không bị lơ lửng)
    for (const [rx, dir] of [[wx + 2, 1], [wx + 6, 1], [wx + ww - 3, -1], [wx + ww - 7, -1]]) {
      const sway = Math.sin(t * 1.7 + rx * 0.25) * 1.2;
      for (let h = 0; h < 13; h++) {
        c.fillStyle = h < 4 ? '#153428' : h < 9 ? '#265c43' : '#4a7f57';
        c.fillRect(Math.round(rx + dir * h * 0.2 + sway * (h / 12)), wy + h, h < 6 ? 2 : 1, 1);
      }
    }
    c.globalAlpha = 1;
  }

  paint() {
    const t = this.clock;
    if (this.phase === REEL) {
      this.rect(185 + SHIFT, 5, 110, 207, 'd4ac65');
      this.rect(187 + SHIFT, 7, 106, 203, '10222b');
      this.text(this.place, 240 + SHIFT, 21, 11, 'ffdc94');
      for (let i = 0; i < 9; i++) {
        this.rect(194 + SHIFT, 26 + i * 20, 70, 20, DEPTHS[i]);
        this.rect(194 + SHIFT, 26 + i * 20, 6, 1, 'bdc8ae');
        this.rect(204 + SHIFT + fposmod(i * 23, 52), 203 - fposmod(i * 37 + t * 21, 172), 2, 2, '86bbc6');
      }
      const r = RADIUS, top = 204 - this.marker - r, inside = Math.abs(this.marker - this.target) <= r;
      this.rect(196 + SHIFT, top, 66, 2 * r, inside ? '67db9c99' : '65bf8d55');
      for (const y of [top, top + 2 * r - 2]) this.rect(196 + SHIFT, y, 66, 2, 'aaf5b7');
      this.shadow(228 + SHIFT + Math.sin(t * 6) * 4, 204 - this.target, t, inside ? 0.6 : 1);
      this.rect(271 + SHIFT, 26, 14, 178, '071218');
      this.rect(273 + SHIFT, 204 - 178 * this.progress, 10, 178 * this.progress, inside ? 'ffcc65' : 'df8164');
      this.rect(62, 215, 356, 46, '0c1b25f5');
      this.caption('Giữ F để nâng  •  Thả để hạ  •  X để rời', 233, 12, 'fcdaa1');
      this.caption($fmt('Giữ cá trong vùng xanh   ·   %d%%', $int(this.progress * 100)), 251, 11, 'a8e1cc');
      return;
    }
    if (this.phase === HAUL) return;
    if (this.phase === END && this.got) { this.paintCatch(); return; }

    // ------------------------------------------------------------ Cutscene phao nổi & bóng cá rỉa mồi -> đớp thật
    const c = this.panel._cx;
    const isBite = this.phase === BITE;
    const shX = this.shakeT > 0 ? Math.round(Math.sin(t * 58) * 2.4 * (this.shakeT / 0.25)) : 0;
    const shY = this.shakeT > 0 ? Math.round(Math.cos(t * 52) * 1.6 * (this.shakeT / 0.25)) : 0;
    const L = 240 + shX, T = 72 + shY, W = 228, H = 148, mid = L + W / 2;
    const pal = waterPalette(this.hour());

    // Viền gỗ chạm đồng cổ điển (nhấp nháy vàng sáng khi cá đớp thật!)
    const glowFrame = isBite && Math.sin(t * 22) > 0;
    this.rect(L - 2, T - 2, W + 4, H + 4, glowFrame ? '#ffe588' : '#2a1b10');
    this.rect(L, T, W, H, glowFrame ? '#ffcc54' : '#d4aa66');
    this.rect(L + 2, T + 2, W - 4, H - 4, '#0c1b24');
    // Đinh đồng bốn góc
    for (const [rx, ry] of [[L + 1, T + 1], [L + W - 3, T + 1], [L + 1, T + H - 3], [L + W - 3, T + H - 3]]) {
      this.rect(rx, ry, 2, 2, '#fff0b8');
    }
    this.text(this.place, mid, T + 16, 11, isBite ? 'ffe588' : 'ffdf9b');

    // Khung mặt nước pixel đa tầng
    const wx = L + 9, wy = T + 22, ww = W - 18, wh = 86;
    const waterLineY = wy + 34; // mặt thoáng chứa phao nổi
    c.save();
    c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    // Dải màu chuyển độ sâu nước
    const bandH = Math.ceil(wh / pal.bands.length);
    pal.bands.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(wx, wy + i * bandH, ww, bandH + 1);
    });
    // Dải ánh sáng trời trên rìa mặt nước trên cùng + tia nắng xiên trong nước
    c.fillStyle = pal.sky;
    c.globalAlpha = 0.30;
    c.fillRect(wx, wy, ww, 7);
    c.fillStyle = pal.glint;
    for (let i = 0; i < 3; i++) {
      const bx0 = wx + 28 + i * 68 + Math.sin(t * 0.45 + i * 2) * 6;
      c.globalAlpha = 0.06;
      c.beginPath();
      c.moveTo(bx0, wy);
      c.lineTo(bx0 + 18, wy);
      c.lineTo(bx0 + 52, wy + wh);
      c.lineTo(bx0 + 24, wy + wh);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;

    // Ánh nắng / gợn sóng lung linh (caustics)
    c.fillStyle = pal.glint;
    for (let i = 0; i < 24; i++) {
      const sy = wy + 4 + ((i * 17) % (wh - 10));
      const spd = sy < waterLineY ? 14 : 7;
      const sx = wx + fposmod(i * 61 + t * spd * (i % 2 ? 1 : 0.7), ww - 12);
      const sw = 4 + (i % 8);
      c.globalAlpha = sy < waterLineY ? 0.34 : 0.14;
      c.fillRect(Math.round(sx), Math.round(sy), sw, 1);
    }
    c.globalAlpha = 1;

    // Đá cuội mờ dưới đáy + hạt sáng lơ lửng
    c.fillStyle = pal.deep;
    c.globalAlpha = 0.55;
    for (let i = 0; i < 8; i++) {
      const px = wx + 12 + i * 27 + ((i * 7) % 9);
      const pw = 6 + (i % 4) * 3;
      c.fillRect(px, wy + wh - 3 - (i % 2), pw, 3);
    }
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.18;
      c.fillStyle = pal.glint;
      c.fillRect(wx + fposmod(i * 43 + t * 4, ww), wy + 42 + ((i * 13) % 40), 1, 1);
    }
    c.globalAlpha = 1;

    // Lá súng & lau sậy ven bờ
    this.drawPondFraming(wx, wy, ww, wh, t, pal);

    // Đường sáng mặt thoáng tinh tế phía sau phao
    c.fillStyle = pal.glint;
    c.globalAlpha = 0.14;
    c.fillRect(wx, waterLineY, ww, 1);
    c.globalAlpha = 1;

    // Toạ độ phao nổi bồng bềnh trên mặt nước
    const bobBaseX = mid + 4 * Math.sin(t * 1.45);
    const bobBaseY = waterLineY + Math.sin(t * 2.9) * 1.6;
    const bobX = bobBaseX + (isBite ? Math.sin(t * 36) * 2.2 : 0);
    const bobY = bobBaseY + this.bobY;

    // Bóng cá đen bơi dưới mặt nước (tới đớp nhử -> lao đớp thật kéo chìm!)
    if (this.fishPos.show) {
      const fAlpha = this.phase === END ? 0.45 : 0.94;
      this.drawBlackFishShadow(this.fishPos.x, this.fishPos.y, this.fishPos.ang, t, this.fishPos.wag, fAlpha);
    }

    // Các vòng sóng lan toả trên mặt nước quanh phao
    for (const rp of this.ripples) {
      const k = rp.age / rp.life;
      this.drawPixelRipple(rp.x, rp.y, rp.r, rp.r * 0.30, (1 - k) * 0.85, rp.col);
    }

    // Dây câu mảnh cong nhẹ khi chờ, căng thẳng tít khi cá kéo phao chìm!
    const rodTip = new Vector2(L + 10, wy + 2);
    const lineEnd = new Vector2(bobX, bobY - 10);
    const sag = isBite ? 0 : 12 + 2.5 * Math.sin(t * 2.9);
    const cpX = mixN(rodTip.x, lineEnd.x, 0.5), cpY = mixN(rodTip.y, lineEnd.y, 0.5) + sag;
    c.strokeStyle = isBite ? '#fff6ca' : 'rgba(246, 238, 208, 0.85)';
    c.lineWidth = isBite ? 1.5 : 1;
    c.beginPath();
    c.moveTo(rodTip.x, rodTip.y);
    c.quadraticCurveTo(cpX, cpY, lineEnd.x, lineEnd.y);
    c.stroke();

    // Bóng phao in lờ mờ trên mặt nước
    c.globalAlpha = 0.26 * (1 - this.submerge * 0.65);
    c.fillStyle = pal.deep;
    c.fillRect(Math.round(bobX - 4), Math.round(waterLineY + 1), 9, 3);
    c.globalAlpha = 1;

    // Phao nổi tách 2 lớp cắt theo waterLineY: trên mặt nước sắc nét, dưới mặt nước mờ ảo (không có mảng vuông đè nước!)
    c.save();
    c.beginPath(); c.rect(wx, wy, ww, waterLineY + 1 - wy); c.clip();
    this.drawBobber(bobX, bobY, this.bobTilt, isBite);
    c.restore();

    c.save();
    c.beginPath(); c.rect(wx, waterLineY + 1, ww, wy + wh - (waterLineY + 1)); c.clip();
    c.globalAlpha = isBite ? 0.42 : 0.64;
    this.drawBobber(bobX, bobY, this.bobTilt, isBite);
    c.restore();

    // Cột nước tung trắng xoá lúc cá vừa đớp thật kéo chìm phao
    if (isBite && this.biteT < 0.30) {
      const sp = this.biteT / 0.30;
      const spread = 6 + sp * 14;
      const rise = Math.sin(sp * Math.PI) * 16;
      c.fillStyle = pal.foam;
      c.globalAlpha = (1 - sp) * 0.95;
      for (const sgn of [-1, -0.55, 0, 0.55, 1]) {
        const sx = Math.round(bobX + sgn * spread);
        const sy = Math.round(waterLineY - rise * (1 - Math.abs(sgn) * 0.4));
        c.fillRect(sx, sy, Math.abs(sgn) < 0.6 ? 2 : 1, Math.max(2, Math.round(6 * (1 - sp * 0.6))));
      }
      c.globalAlpha = 1;
    }

    // Dải bọt sóng mảnh lướt ngang ngay trước chân phao (cảm giác phao nổi thật TRONG nước)
    c.fillStyle = pal.foam;
    const foamShift = Math.sin(t * 3.1) * 2.2;
    c.globalAlpha = isBite ? 0.94 : 0.65;
    c.fillRect(Math.round(bobX - 5 + foamShift * 0.4), Math.round(waterLineY + 1), isBite ? 12 : 5, 1);
    c.fillRect(Math.round(bobX + 2 - foamShift * 0.5), Math.round(waterLineY + 2), isBite ? 6 : 3, 1);
    c.globalAlpha = 1;

    // Bọt khí sủi lên khi cá kéo phao chìm
    for (const b of this.bubbles) {
      const k = b.age / b.life;
      c.globalAlpha = (1 - k) * 0.85;
      c.fillStyle = '#e5ffff';
      c.fillRect(Math.round(b.x), Math.round(b.y), b.r, b.r);
    }
    c.globalAlpha = 1;

    // Giọt nước bắn tung toé
    for (const d of this.droplets) {
      const k = d.age / d.life;
      c.globalAlpha = 1 - k * k;
      c.fillStyle = d.col;
      c.fillRect(Math.round(d.x), Math.round(d.y), d.sz, d.sz);
    }
    c.globalAlpha = 1;
    c.restore();

    // Dấu "!" vàng bật lên ngoài vùng clip để không bị cắt mép trên khi vừa nảy!
    if (isBite) {
      const pop = easeOut(clamp01(this.biteT / 0.16));
      const exX = Math.round(bobX);
      const exY = Math.round(waterLineY - 20 - (1 - pop) * 5 + Math.sin(t * 28) * 1.4);
      c.fillStyle = '#241406';
      c.fillRect(exX - 4, exY - 11, 8, 18);
      c.fillRect(exX - 5, exY - 10, 10, 16);
      c.fillStyle = '#ffd154';
      c.fillRect(exX - 3, exY - 9, 6, 9);
      c.fillRect(exX - 3, exY + 2, 6, 3);
      c.fillStyle = '#fff9d6';
      c.fillRect(exX - 2, exY - 8, 2, 6);
      c.fillRect(exX - 2, exY + 2, 2, 1);
    }

    // Khung chỉ dẫn bên dưới mặt nước
    this.text(this.message, mid, T + 123, 10, isBite ? 'ffd15c' : 'fff2d4');
    this.text(
      (this.phase === WAIT ? 'Chờ phao chìm hẳn…' : isBite ? 'F  •  GIẬT CẦN NGAY!' : 'F  •  Thả lại') + '      X  •  Rời đi',
      mid, T + 139, 9, isBite ? 'ffe99a' : '93d8cb',
    );
  }

  /** Bóng cá chung cho mọi món đang cắn câu, tâm ở (x, y); k: độ mạnh khi quẫy. */
  shadow(x, y, t, k) {
    const x0 = Math.round(x - SHAPE.length / 2), y0 = Math.round(y);
    const wag = (i) => Math.round(3 * k * (i / SHAPE.length) ** 1.5 * Math.sin(t * 14 - i * 0.18));
    SHAPE.forEach((h, i) => this.rect(x0 + i - 1, y0 + wag(i) - h - 1, 3, 2 * h + 2, '10222b'));
    SHAPE.forEach((h, i) => this.rect(x0 + i, y0 + wag(i) - h, 1, 2 * h, 'd5faf5'));
    this.rect(x0 + 4, y0 - 3, 2, 2, '10222b');
  }

  /** Con cá đang quẫy, tâm ở (x, y), mỗi điểm ảnh rộng s. */
  fish(f, x, y, s, t) {
    const c = this.brush ??= Object.assign(document.createElement('canvas'), { width: STAGE.w, height: STAGE.h }).getContext('2d');
    if (!drawFish(c, f, t)) return;
    this.panel._cx.imageSmoothingEnabled = false;
    this.panel._cx.drawImage(c.canvas, x - (STAGE.w * s) / 2, y - (STAGE.h * s) / 2, STAGE.w * s, STAGE.h * s);
  }

  /** Thẻ khoe món vừa câu được. */
  paintCatch() {
    const { f, size, first, best } = this.got, tone = f.trash ? 'c9c2b0' : TONE[f.rare];
    this.rect(135 + CARD, 62, 210, 162, 'd9b477');
    this.rect(136 + CARD, 63, 208, 160, '0d1b24');
    this.rect(146 + CARD, 72, 188, 78, '193541');
    for (let i = 0; i < 26; i++) this.rect(148 + CARD + fposmod(i * 71 + this.clock * 9, 178), 76 + ((i * 29) % 70), 4 + (i % 7), 1, '84d5c938');
    const c = this.panel._cx;
    c.save();
    c.beginPath(); c.rect(146 + CARD, 72, 188, 78); c.clip(); // quẫy mạnh mấy cũng không tràn ra ngoài khung nước
    this.fish(f, 240 + CARD, 111, 4 / 3, this.clock - this.landed);
    c.restore();
    if (first) { this.rect(296 + CARD, 72, 38, 14, 'ffc759'); this.text('MỚI!', 315 + CARD, 82, 9, '2a1a08'); }
    this.text(f.name, 240 + CARD, 167, 14, 'fff2d4');
    this.text(f.trash ? 'Rác' : '★'.repeat(f.rare) + '  ' + RARITY[f.rare], 240 + CARD, 182, 10, tone);
    this.text(f.trash ? f.note : `Dài ${cm(size)}  •  ${f.price} vàng tại Haldor${best ? '  •  Kỷ lục!' : ''}`, 240 + CARD, 196, 9, best ? 'ffc759' : 'a8e1cc');
    this.text('F  •  Thả tiếp        X  •  Rời đi', 240 + CARD, 214, 9, '93d8cb');
  }
  text(txt, x, y, size, c) { this.panel.draw_string(null, new Vector2(x - 100, y), txt, 1, 200, size, new Color(c)); }

  start(where) {
    if (this.visible || !SaveManager.has_item('steel_hook') || this.get_tree().paused) {
      return;
    }
    this.stage?.host?._sheathe_sword?.(true);
    this.spot = where;
    this.show();
    this.stage?.open();
    this.get_tree().paused = true;
    this.set_process(true);
    this.cast();
  }

  cast() {
    this.phase = WAIT;
    this.got = null;
    this.stage?.cast();
    this.prey = bite(this.spot, this.hour(), this.sky(), this.rng.randf());
    this.might = this.prey.rare || 1 + Math.floor(3 * this.rng.randf());
    this.progress = 0.3;

    // Lập kịch bản: phao nổi bồng bềnh -> bóng cá bơi vào -> 2..3 cú đớp nhử -> đớp thật kéo chìm!
    this.waitT = 0;
    this.biteT = 0;
    this.curNib = -1;
    this.side = this.rng.randf() < 0.5 ? -1 : 1;
    this.idleEnd = randf_range(0.85, 1.35);
    this.approachEnd = this.idleEnd + randf_range(1.05, 1.5);
    const nCount = 2 + (this.rng.randf() < 0.55 ? 1 : 0); // 2 hoặc 3 cú đớp nhử hồi hộp
    this.nibbles = [];
    let cur = this.approachEnd + randf_range(0.18, 0.38);
    for (let i = 0; i < nCount; i++) {
      this.nibbles.push({ t: cur, dur: 0.42, power: 0.65 + this.rng.randf() * 0.45 });
      cur += randf_range(0.88, 1.42);
    }
    this.biteAt = cur + randf_range(0.28, 0.65);
    this.timer = this.biteAt;

    // Khởi tạo vật lý phao vừa rơi xuống mặt nước
    this.bobY = -8;
    this.bobVy = 48;
    this.bobTilt = 0.25 * this.side;
    this.bobVtilt = 0;
    this.submerge = 0;
    this.nibPulse = 0;
    this.shakeT = 0;
    this.ripples = [];
    this.droplets = [];
    this.bubbles = [];
    this.fishPos = { x: 354, y: 128, ang: 0, show: false, wag: 1, dive: 0 };
    this.spawnRipple(354, 128, 22, 1.1, '#dafdf5');
    this.spawnDrops(354, 128, 5, 0.45);
    this.message = 'Phao đang nổi trên mặt nước…';
  }

  close() {
    this.stage?.leave();
    this.hide();
    this.set_process(false);
    this.get_tree().paused = false;
  }

  land() {
    const f = this.prey, size = sizeOf(f);
    this.got = { f, size, ...keep(f, size) };
    this.landed = this.clock;
    if (!this.stage) return this.finish('');
    this.phase = HAUL;               // cá vọt lên, Kael đỡ bằng hai tay, xong mới hiện thẻ
    this.stage.begin(f);
  }

  finish(msg) {
    this.phase = END;
    this.message = msg;
    this.timer = 0.45;
  }

  strike() {
    if (this.phase === WAIT) {
      this.finish('Giật quá sớm • Cá đã giật mình bơi đi');
    } else if (this.phase === BITE) {
      this.phase = REEL;
      this.speed = 0;
      this.fish_speed = 0;
      this.change = 0.55;
      this.marker = RADIUS;
      this.target = this.marker + 7;
      this.aim = this.target;
    } else if (this.phase === HAUL) {
      if (this.stage.held) this.finish(''); // sốt ruột thì bấm F để xem thẻ luôn
    } else if (this.phase === END) {
      if (this.timer <= 0) {
        this.cast();
      }
    }
  }

  /** Cập nhật vật lý lò xo phao, quỹ đạo bóng cá rỉa mồi và các hạt sóng/nước/bọt khí. */
  stepBobberScene(dt) {
    const L = 240, T = 72, W = 228, mid = L + W / 2, wy = T + 22, waterLineY = wy + 34;
    const bobBaseX = mid + 4 * Math.sin(this.clock * 1.45);
    const bobBaseY = waterLineY + Math.sin(this.clock * 2.9) * 1.6;

    this.shakeT = Math.max(0, this.shakeT - dt);
    this.nibPulse = Math.max(0, this.nibPulse - dt * 2.4);

    // Tạo sóng gợn nhẹ đều đặn quanh phao khi đang nổi
    if (this.phase === WAIT && Math.random() < dt * 1.35) {
      this.spawnRipple(bobBaseX, waterLineY + 1, 14 + this.rng.randf() * 8, 1.15, '#b6efe5');
    }

    if (this.phase === WAIT) {
      this.waitT += dt;
      const wt = this.waitT;

      // 1) Bóng cá màu đen tiến lại gần rồi đớp nhử
      const spawnX = mid + this.side * 124;
      const spawnY = waterLineY + 38;
      const kissX = bobBaseX + this.side * 7;
      const kissY = waterLineY + 6;
      const hoverX = bobBaseX + this.side * 24;
      const hoverY = waterLineY + 15;

      if (wt < this.idleEnd) {
        this.fishPos.show = false;
        this.message = 'Phao đang nổi trên mặt nước…';
      } else if (wt < this.approachEnd) {
        const k = easeIO((wt - this.idleEnd) / Math.max(0.01, this.approachEnd - this.idleEnd));
        const fx = mixN(spawnX, hoverX, k);
        const fy = mixN(spawnY, hoverY, k) + Math.sin(k * Math.PI * 2) * 3;
        this.fishPos = { x: fx, y: fy, ang: this.side > 0 ? 0.14 : Math.PI - 0.14, show: true, wag: 0.9, dive: 0 };
        this.message = 'Bóng cá đang tiến lại gần…';
      } else {
        // Xử lý từng cú đớp nhử ("đớp đớp nhử")
        let fx = hoverX, fy = hoverY, wag = 0.72, ang = this.side > 0 ? 0.08 : Math.PI - 0.08;
        let inNib = false;
        for (let i = 0; i < this.nibbles.length; i++) {
          const nb = this.nibbles[i];
          if (wt >= nb.t && wt < nb.t + nb.dur) {
            inNib = true;
            const u = (wt - nb.t) / nb.dur;
            // Tiến vọt chạm phao (u=0..0.38) rồi lùi lại nhìn chằm chằm (u=0.38..1)
            const lunge = u < 0.38 ? easeOut(u / 0.38) : 1 - easeIO((u - 0.38) / 0.62);
            fx = mixN(hoverX, kissX, lunge);
            fy = mixN(hoverY, kissY, lunge);
            ang = this.side > 0 ? 0.08 + 0.28 * lunge : Math.PI - (0.08 + 0.28 * lunge);
            wag = 1.65;
            if (this.curNib < i && u >= 0.32) {
              this.curNib = i;
              this.bobVy += 74 * nb.power;
              this.bobVtilt += (this.side > 0 ? -3.4 : 3.4) * nb.power;
              this.nibPulse = 1;
              this.spawnRipple(bobBaseX, waterLineY + 1, 20 + nb.power * 6, 0.85, '#e8fffb');
              this.spawnDrops(bobBaseX, waterLineY, 4, 0.45 * nb.power);
              audio.play('audio/drip.wav', -13, 1.35 + i * 0.12);
              this.message = i === this.nibbles.length - 1 ? 'Phao rung mạnh… chờ chút!' : 'Cá đang đớp nhử…';
            }
            break;
          }
        }
        if (!inNib) {
          // Chờ nhịp đớp thật: cá lượn nhẹ lơ lửng, giữ căng thẳng hồi hộp
          const sway = Math.sin(this.clock * 2.6);
          const readyStrike = Math.max(0, 1 - (this.biteAt - wt) / 0.35);
          fx = hoverX + sway * 3 - this.side * readyStrike * 5;
          fy = hoverY + Math.cos(this.clock * 2.1) * 2.2;
          ang = this.side > 0 ? 0.06 + readyStrike * 0.15 : Math.PI - 0.06 - readyStrike * 0.15;
          wag = 0.7 + readyStrike * 1.1;
        }
        this.fishPos = { x: fx, y: fy, ang, show: true, wag, dive: 0 };
      }

      // Lò xo phao nổi tự nhiên
      this.bobVy += (-68 * this.bobY - 6.8 * this.bobVy) * dt;
      this.bobY += this.bobVy * dt;
      this.bobVtilt += (-46 * this.bobTilt - 6.2 * this.bobVtilt) * dt;
      this.bobTilt += this.bobVtilt * dt;
      this.submerge = clamp01(this.submerge + (clamp01((this.bobY - 4) / 14) - this.submerge) * Math.min(1, dt * 12));
    } else if (this.phase === BITE) {
      this.biteT += dt;
      const diveK = easeOut(clamp01(this.biteT / 0.28));
      // Cá ngậm chặt phao, cắm đầu lôi tụt xuống đáy!
      const fx = bobBaseX + this.side * (8 * (1 - diveK) - 12 * diveK) + Math.sin(this.clock * 28) * 2.2;
      const fy = waterLineY + 12 + 26 * diveK;
      this.fishPos = { x: fx, y: fy, ang: this.side > 0 ? -0.68 : Math.PI + 0.68, show: true, wag: 2.3, dive: diveK };

      const targetY = 17 + 3 * Math.sin(this.clock * 24);
      this.bobY += (targetY - this.bobY) * Math.min(1, dt * 20);
      this.bobTilt += ((this.side > 0 ? -0.35 : 0.35) - this.bobTilt) * Math.min(1, dt * 16);
      this.submerge = clamp01(this.submerge + (1 - this.submerge) * Math.min(1, dt * 15));

      if (Math.random() < dt * 16) this.spawnBubbles(bobBaseX, waterLineY + 8, 1);
      if (Math.random() < dt * 4.5) this.spawnRipple(bobBaseX, waterLineY + 1, 32, 0.72, '#ffffff');
    } else if (this.phase === END) {
      // Nếu giật sớm hoặc hụt: bóng cá hoảng sợ quay đầu lao ra xa (đúng chiều mõm)!
      if (this.fishPos.show) {
        this.fishPos.x += this.side * 150 * dt;
        this.fishPos.y += 18 * dt;
        this.fishPos.ang = this.side > 0 ? Math.PI + 0.12 : -0.12;
        this.fishPos.wag = 2.4;
      }
      this.bobVy += (-68 * this.bobY - 6.8 * this.bobVy) * dt;
      this.bobY += this.bobVy * dt;
      this.submerge *= Math.max(0, 1 - dt * 6);
    }

    // Cập nhật sóng, giọt nước bắn và bọt khí
    this.ripples = this.ripples.filter((rp) => {
      rp.age += dt;
      rp.r = mixN(2, rp.maxR, easeOut(rp.age / rp.life));
      return rp.age < rp.life;
    });
    this.droplets = this.droplets.filter((d) => {
      d.age += dt;
      d.vy += 175 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      return d.age < d.life;
    });
    this.bubbles = this.bubbles.filter((b) => {
      b.age += dt;
      b.y += b.vy * dt;
      b.x += Math.sin(this.clock * 14 + b.y) * 0.25;
      return b.age < b.life && b.y > waterLineY;
    });
  }

  reel(dt, lift) {
    const r = RADIUS;
    this.speed = clampf(this.speed + (lift ? 510 : -395) * dt, -195, 184);
    this.marker += this.speed * dt;
    if (this.marker < r) {
      this.marker = r;
      this.speed = Math.abs(this.speed) * 0.35;
    } else if (this.marker > HEIGHT - r) {
      this.marker = HEIGHT - r;
      this.speed = 0;
    }
    this.change -= dt;
    let pace = PACE[this.might];
    if (this.change <= 0) {
      this.change = this.rng.randf_range(0.72, 1.68) - 0.06 * this.might;
      this.aim = clampf(this.target + this.rng.randf_range(-1, 1) * pace * 1.5, 7, HEIGHT - 7);
      if (Math.abs(this.aim - this.target) < 26) {
        this.aim = clampf(this.target + (this.target < 90 ? 36 : -36), 7, HEIGHT - 7);
      }
    }
    this.fish_speed = move_toward(this.fish_speed, clampf((this.aim - this.target) * 4, -pace, pace), dt * pace * 6);
    this.target = clampf(this.target + this.fish_speed * dt, 6, HEIGHT - 6);
    this.progress = clampf(this.progress + dt * (Math.abs(this.target - this.marker) <= r ? GAIN[this.might] : -0.19), 0, 1);
    if (this.progress <= 0) {
      this.finish('Cá đã tuột khỏi lưỡi câu');
    } else if (this.progress >= 1) {
      this.land();
    }
  }

  _input(e) {
    if (!this.visible) {
      return;
    }
    this.get_viewport().set_input_as_handled();
    if (e instanceof InputEventMouseButton && $t(e.pressed) && e.button_index === MOUSE_BUTTON_LEFT) {
      this.strike();
    }
    if (!(e instanceof InputEventKey) || !$t(e.pressed) || $t(e.echo)) {
      return;
    }
    if ($in(e.keycode, [KEY_ESCAPE, KEY_X])) {
      this.close();
    } else if ($in(e.keycode, [KEY_F, KEY_SPACE, KEY_ENTER])) {
      this.strike();
    }
  }

  _process(dt) {
    this.clock += dt;
    this.timer -= dt;
    if (this.phase === WAIT || this.phase === BITE || (this.phase === END && !this.got)) {
      this.stepBobberScene(dt);
    }
    this.stage?.update(dt, this.phase, (this.target - HEIGHT / 2) / (HEIGHT / 2), { nib: this.nibPulse, sub: this.submerge });
    if (this.phase === HAUL) {
      if (this.stage.done) this.finish('');
    } else if (this.phase === REEL) {
      let lift = Input.is_key_pressed(KEY_F) || Input.is_key_pressed(KEY_SPACE) || Input.is_key_pressed(KEY_ENTER) || Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT);
      let left = Math.min(dt, 0.12);
      while (left > 0 && this.phase === REEL) {
        let step = Math.min(left, 1 / 120);
        this.reel(step, lift);
        left -= step;
      }
    } else if (this.timer <= 0) {
      if (this.phase === WAIT) {
        this.phase = BITE;
        this.biteT = 0;
        this.shakeT = 0.25;
        this.timer = 1.9 - 0.1 * this.might;
        this.bobVy = 165;
        this.bobVtilt = this.side > 0 ? -6.5 : 6.5;
        const bx = 240 + 114 + 4 * Math.sin(this.clock * 1.45), wy = 72 + 22 + 34;
        this.spawnRipple(bx, wy + 1, 38, 0.9, '#ffffff');
        this.spawnRipple(bx, wy + 1, 24, 0.65, '#b6f7ef');
        this.spawnDrops(bx, wy, 14, 1.05);
        this.spawnBubbles(bx, wy + 10, 8);
        audio.play('audio/drip.wav', -2, 0.65);
        this.message = 'PHAO CHÌM!  •  Nhấn F giật cần!';
      } else if (this.phase !== END) {
        this.finish('Cá đã tuột khỏi lưỡi câu');
      }
    }
    this.panel.queue_redraw();
  }
}
$consts(Fishing, { WAIT, BITE, REEL, END, HAUL, HEIGHT, });
