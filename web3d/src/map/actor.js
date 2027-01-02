// Người đứng, người đi ngoài đồng (người đi đường, nhân vật của sự kiện): một hình anim8 12 x 16 ô, chỉ dựng khi Kael tới gần.
import { BaseMaterial3D, Color, GeometryInstance3D, Node3D, Sprite3D, SpriteBase3D, Vector2, Vector2i, Vector3, load } from '../ch1/gd.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const POSES = new Set(['kneel', 'lie', 'collapse', 'nod', 'tremble', 'kneel_nod']);
/** Người Dawnlight mặc hình gốc (người chơi bỏ bộ hình vẽ lại ngày 1/1): tên -> [tờ hình, màu, cỡ]. */
const LOOK = {
  ambrose: ['aldous'], halric: ['lord'], lorcan: ['bard'], nessa: ['hanna', [0.95, 0.88, 0.82]], garrod: ['smith', [0.92, 0.86, 0.8]],
  hild: ['guard2', [0.86, 0.9, 1.05]], runa: ['lady', [0.66, 0.62, 0.66]], colm: ['kid', [0.9, 0.86, 0.82], 0.7], pia: ['girl'], fergus: ['oldman1', [0.8, 0.76, 0.72]],
};
export const sheetOf = (name) => LOOK[name]?.[0] ?? name;
/** Dáng trong cảnh phim vẫn dùng đúng hình gốc (người chơi bỏ mọi tờ dáng vẽ riêng): cả người nghiêng và hạ xuống, không co giãn. -> [nghiêng, lắc, hạ, lệch ngang]. */
const LIE = [0, Math.PI / 2, 0.3, 0.85];      // nằm nghiêng, mặt hướng ra ngoài, giữa người ở đúng chỗ đứng
function plainPose(name, k) {
  const wave = Math.sin(k * Math.PI);
  if (name === 'kneel') return [0.2, 0, -0.26, 0];
  if (name === 'kneel_nod') return [0.2 + 0.16 * wave, 0, -0.26, 0];
  if (name === 'nod') return [0.2 * wave, 0, 0, 0];
  if (name === 'tremble') return [0.05, 0.035 * Math.sin(k * Math.PI * 4), 0, 0];
  if (name === 'lie') return LIE;
  if (k < 0.5) return [0.4 * k, 0, -0.52 * k, 0];      // ngã: khuỵu gối rồi đổ nghiêng
  const u = (k - 0.5) * 2, v = u * u; return [0.2 * (1 - u), LIE[1] * v, -0.26 + 0.56 * v, LIE[3] * v];
}

export class Actor {
  /** o: {sheet, x, z, tint, scale, speed, name, zone: phòng trong nhà mà người này đứng (toạ độ vẫn là của bản đồ), lift: lơ lửng cao bao nhiêu, glow: tự sáng}. */
  constructor(host, o) {
    const old = LOOK[o.sheet]; this.host = host; this.sheet = old?.[0] ?? o.sheet; this.name = o.name; this.x = o.x; this.z = o.z; this.y = 0;
    this.speed = o.speed ?? 1.25; this.tint = o.tint ?? old?.[1]; this.big = old?.[2] ?? o.scale ?? (/girl|boy|kid|colm|pia/.test(o.sheet) ? 0.8 : 1);
    this.dir = o.dir ?? 0; this.t = Math.random() * 12; this.moving = false; this.goal = null; this.hidden = false;
    this.zone = o.zone ?? 'village'; this.lift = o.lift ?? 0; this.glow = !!o.glow; this.afloat = null; this.y = o.y ?? 0;
    this.rows = o.rows ?? 16; this.px = o.px;      // quái có 24 hàng: ô hình 80 điểm, cỡ điểm px
    this.pose = null; this.poseT = 0; this.poseF = null; this.poseLoop = true; this.poseSpeed = 8;
  }
  make() {
    const n = this.node = new Node3D(), s = this.spr = new Sprite3D(), hi = this.sheet === 'kael';
    Object.assign(s, { texture: load(`res://assets/anim8/${this.sheet}.png`), hframes: 12, vframes: 16, pixel_size: (hi ? 0.0175 : 0.035) * this.big, offset: new Vector2(0, hi ? 54 : 27), texture_filter: BaseMaterial3D.TEXTURE_FILTER_NEAREST, shaded: !this.glow, alpha_cut: SpriteBase3D.ALPHA_CUT_DISCARD, cast_shadow: GeometryInstance3D.SHADOW_CASTING_SETTING_ON });
    if (this.rows === 24) { Object.assign(s, { vframes: 24, pixel_size: this.px * this.big }); s.offset = new Vector2(0, 33); }
    if (this.tint) s.modulate = new Color(...this.tint);
    n.add_child(s);
    this.host._zone_roots[this.zone].add_child(n);
  }
  /** Bật/tắt dáng trong cảnh phim (xem plainPose); frame 0 tới 11: giữ đúng nhịp đó, không thì tự chạy. */
  setPose(name, { loop = true, speed = 8, frame = null } = {}) {
    if (!this.node) this.make();
    if (this.pose && !name) { this.node.rotation = new Vector3(0, 0, 0); this.node._floor = true; }
    if (this.pose !== name) this.poseT = 0;
    this.pose = POSES.has(name) ? name : null; this.poseLoop = loop; this.poseSpeed = speed; this.poseF = frame;
  }
  /** Quay mặt về p. */
  look(p) { this.dir = this.host._vec_to_dir8(new Vector2(p.x - this.x, p.z - this.z)); }
  go(x, z) { this.goal = { x, z }; }
  /** Đi một bước về goal; trả về true khi đã tới hoặc không có chỗ nào để tới. */
  step(dt) {
    const g = this.goal;
    if (!g) { this.moving = false; return true; }
    const d = dist(this, g), s = this.speed * dt;
    if (d <= Math.max(s, 0.1)) { this.goal = null; this.moving = false; return true; }
    this.look(g); this.moving = true;
    this.x += ((g.x - this.x) / d) * s; this.z += ((g.z - this.z) / d) * s;
    return false;
  }
  draw(dt, near = true) {
    const on = near && !this.hidden;
    if (!on) { if (this.node) this.node.visible = false; return; }
    if (!this.node) this.make();
    const y = this.host.map.physics.groundAt(this.x, this.z, this.y + 0.5, 1.5);
    if (this.afloat != null) this.y = this.afloat; else if (y !== null) this.y = y;
    this.node.visible = true; const o = this.host.ZONE_OFFSETS[this.zone]; this.node.position = new Vector3(this.x - o.x, this.y + this.lift - o.y, this.z - o.z);
    if (this.pose) {
      this.poseT += dt * this.poseSpeed;
      const down = this.pose === 'kneel' || this.pose === 'lie', k = this.poseF != null ? this.poseF / 11 : down ? Math.min(1, this.poseT / 5) : this.poseLoop ? (this.poseT / 12) % 1 : Math.min(1, this.poseT / 12);
      const [rx, rz, dy, dx] = plainPose(this.pose, k), e = this.pose === 'kneel' && this.poseF == null ? k : 1;
      this.node.rotation = new Vector3(rx * e, 0, rz); this.node.position.y += dy * e * this.big; this.node.position.x += dx * this.big; this.node._floor = !dx;
      if (this.poseF == null || this.pose !== 'lie') this.t += dt * 7;
      this.spr.frame_coords = new Vector2i(Math.floor(this.t) % 12, dx ? 0 : this.dir);
      return;
    }
    this.spr.flip_h = false;
    this.t += dt * (this.moving ? 7.2 * this.speed : 7);
    this.spr.frame_coords = new Vector2i(Math.floor(this.t) % 12, this.dir + (this.moving ? 8 : 0));
  }
  free() { this.node?.queue_free(); this.node = null; }
}
export { dist };
