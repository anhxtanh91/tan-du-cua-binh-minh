// Dấu nhiệm vụ: vàng là nhiệm vụ chính, đỏ là nhiệm vụ phụ; "?" là có việc để nhận, "!" là có việc phải nói tiếp hoặc trả.
// Chương 1 tự vẽ dấu trên đầu (peacehaven.js); ở đây vẽ dấu cho người của các phần sau, và đưa mọi dấu lên bản đồ thế giới, bản đồ tròn.
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';

/** Ảnh dấu của Chương 1, theo tên trường trong peacehaven.js. */
const ART = { 'chính?': '_main_offer_tex', 'chính!': '_quest_excl_tex', 'phụ?': '_side_offer_tex', 'phụ!': '_side_excl_tex' };
/** Người đứng trong nhà thì dấu trên bản đồ nằm ở cửa nhà ấy. */
const DOOR = { church: 'enter_church', backroom: 'enter_church', crypt: 'enter_church', crypt_f1: 'enter_church', crypt_f2: 'enter_church', blades: 'sq_enter_blades', coats: 'sq_enter_coats', garan_house: 'sq_garan_door' };
/** TALL: dấu cao bao nhiêu mét; HEAD: đỉnh đầu người lớn cao bao nhiêu mét khi nhìn chếch từ trên xuống. */
const FAR = 62, TALL = 0.72, HEAD = 1.17;

export class QuestMarks {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.list = []; this.wait = 0; this.key = ''; this.pool = [];
    this.root = new THREE.Group(); this.root.name = 'dấu nhiệm vụ'; ch.scene.add(this.root);
    ch.host.marks = this;
  }
  art(mark) { return this.h[ART[mark]]?.t.image; }
  /** Mọi người đang có dấu: {x, z} trên bản đồ, mark; who là người mà file này vẽ dấu trên đầu. */
  gather() {
    const { h, ch } = this, out = [];
    for (const n of h._npcs) {
      const tex = n.node.visible && h._quest_texture(String(n.id)), mark = tex && Object.keys(ART).find((k) => h[ART[k]] === tex);
      if (!mark) continue;
      const p = h.OUTDOOR_ZONES.includes(n.zone) ? n.node.global_position : [...h._interactables].find((q) => q.id === DOOR[n.zone])?.pos;
      if (p) out.push({ x: p.x, z: p.z, mark });
    }
    for (const q of [ch.ch2, ch.ch3, ch.ch4, ch.crew, ch.gates, ch.harbour]) out.push(...q.givers());
    // vùng còn bị chặn thì chưa tới được, đừng chỉ người chơi sang đó
    return out.filter((q) => Number.isFinite(q.x) && !ch.gates.shut(q.x, q.z));
  }
  update(dt, pos, busy) {
    if ((this.wait -= dt) <= 0 || !dt) { this.wait = 0.4; this.list = this.gather(); this.key = this.list.map((q) => `${q.mark}${q.x.toFixed(0)},${q.z.toFixed(0)}`).join(); }
    const on = busy ? [] : this.list.filter((q) => q.who?.on && Math.hypot(q.who.x - pos.x, q.who.z - pos.z) < FAR), t = this.ch.g.time;
    on.forEach((q, i) => {
      const s = this.pool[i] ??= this.sprite(), a = q.who;
      if (s.mark !== q.mark) { s.mark = q.mark; s.material.map = this.tex(q.mark); s.material.needsUpdate = true; }
      s.position.set(a.x, (a.y ?? 0) + HEAD * (a.big ?? 1) + TALL / 2 + 0.06 + Math.sin(t * 5 + i) * 0.05, a.z);
    });
    this.pool.forEach((s, i) => { s.visible = i < on.length; });
  }
  sprite() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ alphaTest: 0.5, toneMapped: false, fog: false })); s.scale.set(TALL * 0.75, TALL, 1); this.root.add(s); return s; }
  tex(mark) {
    const m = this.maps ??= {};
    if (!m[mark]) { const t = m[mark] = new THREE.Texture(this.art(mark)); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.repeat.x = mirror.k; t.needsUpdate = true; }
    return m[mark];
  }
  /**
   * Vẽ dấu lên bản đồ phẳng g; at(q) trả [x, y] theo điểm, hoặc null nếu ra ngoài khung; k là số lần phóng ảnh dấu (18 x 24).
   * Nhiều dấu giống nhau sát nhau thì gộp làm một kèm số người, dấu khác loại thì dạt sang hai bên; kael [x, y] là chỗ ghim của Kael, dấu cũng tránh ra.
   */
  draw(g, at, k, kael = null) {
    const w = 18 * k, tall = 24 * k, put = kael ? [{ x: kael[0], y: kael[1], still: true }] : [];
    for (const q of this.list) {
      const p = at(q); if (!p) continue;
      const same = put.find((o) => o.mark === q.mark && Math.hypot(o.x - p[0], o.y - p[1]) < w);
      if (same) same.n++; else put.push({ mark: q.mark, x: p[0], y: p[1], n: 1 });
    }
    put.sort((a, b) => a.x - b.x);
    for (let r = 0; r < 12; r++) for (let i = 0; i < put.length; i++) for (let j = i + 1; j < put.length; j++) {
      const a = put[i], b = put[j], gap = w * 0.9 - Math.abs(b.x - a.x);
      if (gap > 0 && Math.abs(a.y - b.y) < tall * 0.9) { const e = b.x < a.x ? -1 : 1; if (a.still) b.x += e * gap; else if (b.still) a.x -= e * gap; else { a.x -= (e * gap) / 2; b.x += (e * gap) / 2; } }
    }
    const smooth = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    for (const o of put) {
      if (o.still) continue;
      const img = this.art(o.mark); if (!img?.width) continue;
      g.drawImage(img, Math.round(o.x - w / 2), Math.round(o.y - tall), w, tall);
      if (o.n > 1) { g.font = `700 ${11 * k}px "Segoe UI","Noto Sans",sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineWidth = 3 * k; g.lineJoin = 'round'; g.strokeStyle = '#1c120a'; g.fillStyle = '#fff6dc'; g.strokeText(o.n, o.x + w * 0.2, o.y); g.fillText(o.n, o.x + w * 0.2, o.y); }
    }
    g.imageSmoothingEnabled = smooth;
  }
  dispose() { this.root.removeFromParent(); for (const k in this.maps) this.maps[k].dispose(); }
}
