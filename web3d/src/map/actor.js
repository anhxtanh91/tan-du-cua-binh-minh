// Người đứng, người đi ngoài đồng (người đi đường, nhân vật của sự kiện): một hình anim8 12 x 16 ô, chỉ dựng khi Kael tới gần.
import { BaseMaterial3D, Color, GeometryInstance3D, Node3D, Sprite3D, SpriteBase3D, Vector2, Vector2i, Vector3, load } from '../ch1/gd.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const POSE_ROWS = { kneel: 0, lie: 1, collapse: 2, nod: 3, tremble: 4, kneel_nod: 5 };
const POSE_SHEETS = new Set([
  'seraphina', 'elf_king', 'elf_king_old', 'oriel', 'maelor', 'faelar',
  'ambrose', 'halric', 'lorcan', 'nessa', 'garrod', 'hild', 'runa', 'colm', 'pia', 'fergus',
  'kael', 'aelion', 'thrain', 'farmer', 'hanna', 'kid', 'boy2', 'grandma', 'lady',
  'porter', 'walker', 'maren', 'guard1', 'guard2', 'orc', 'orc_chief',
  'oldman1', 'lord', 'shopper', 'elder_f', 'pg2', 'traitor', 'girl',
]);

export class Actor {
  /** o: {sheet, x, z, tint, scale, speed, name, zone: phòng trong nhà mà người này đứng (toạ độ vẫn là của bản đồ), lift: lơ lửng cao bao nhiêu, glow: tự sáng}. */
  constructor(host, o) {
    this.host = host; this.sheet = o.sheet; this.name = o.name; this.x = o.x; this.z = o.z; this.y = 0;
    this.speed = o.speed ?? 1.25; this.tint = o.tint; this.big = o.scale ?? (/girl|boy|kid|colm|pia/.test(o.sheet) ? 0.8 : 1);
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
  /** Bật/tắt dáng xương cutscene (kneel, lie, collapse, nod, tremble, kneel_nod) — không co kéo scale/rotation. */
  setPose(name, { loop = true, speed = 8, frame = null } = {}) {
    if (!this.node) this.make();
    const s = this.spr;
    if (!name || !POSE_SHEETS.has(this.sheet) || POSE_ROWS[name] == null) {
      if (this._baseTex) { s.texture = this._baseTex; s.vframes = this._baseVf ?? 16; }
      s.flip_h = false;
      this.pose = null; this.poseF = null; this.poseT = 0;
      return;
    }
    if (!this._baseTex) { this._baseTex = s.texture; this._baseVf = s.vframes; }
    const pTex = load(`res://assets/anim8/poses/${this.sheet}.png`);
    if (s.texture !== pTex) { s.texture = pTex; s.vframes = 6; }
    if (this.pose !== name) this.poseT = 0;
    this.pose = name; this.poseLoop = loop; this.poseSpeed = speed; this.poseF = frame;
  }
  /** Nạp sẵn tờ dáng, để lúc quỳ hay ngã hình không nháy mất. */
  warm() { if (POSE_SHEETS.has(this.sheet)) load(`res://assets/anim8/poses/${this.sheet}.png`); return this; }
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
    if (this.pose && POSE_ROWS[this.pose] != null) {
      this.spr.flip_h = this.dir === 1 || this.dir === 2 || this.dir === 3;
      let col = 0;
      if (this.poseF != null) col = Math.max(0, Math.min(11, Math.floor(this.poseF)));
      else {
        this.poseT += dt * this.poseSpeed;
        if (this.pose === 'kneel') col = this.poseT < 5 ? Math.floor(this.poseT) : 5 + (Math.floor(this.poseT - 5) % 7);
        else col = this.poseLoop ? (Math.floor(this.poseT) % 12) : Math.min(11, Math.floor(this.poseT));
      }
      this.spr.frame_coords = new Vector2i(col, POSE_ROWS[this.pose]);
      return;
    }
    this.spr.flip_h = false;
    this.t += dt * (this.moving ? 7.2 * this.speed : 7);
    this.spr.frame_coords = new Vector2i(Math.floor(this.t) % 12, this.dir + (this.moving ? 8 : 0));
  }
  free() { this.node?.queue_free(); this.node = null; }
}
export { dist };
