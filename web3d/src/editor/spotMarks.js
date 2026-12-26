// Người, trùm, ngựa hoang, đồ nhiệm vụ, cướp biển (map/spots.js) hiện trong chế độ xây dựng. Mỗi chỗ là một vật giả mang `town` là lớp này,
// nên chọn, kéo, nhích bằng phím mũi tên và hoàn tác dùng chung đường với các vật khác của editor.js.
import * as THREE from 'three';
import { PIECE } from '../ch2/rooms.js';
import { standing } from '../map/gateKit.js';
import { inSea } from '../sea/islands.js';
import { SEA } from '../map/sea.js';
import { moveSpot, spot } from '../map/spots.js';
import { TOWN } from '../map/town.js';
import { label } from './label.js';

const box = (w, y) => new THREE.Box3(new THREE.Vector3(-w, 0, -w * 0.8), new THREE.Vector3(w, y, w * 0.8));

export class SpotMarks {
  constructor(ed) { this.ed = ed; this.root = new THREE.Group(); this.list = []; this.hide = this.dim = false; }
  /** Dựng lại cả danh sách: lúc vào F2, mở bản đồ khác, dời thành phố. */
  sync() {
    this.clear();
    for (const q of this.ed.ch.places()) {
      const obj = new THREE.Group(), o = { town: this, spot: q, name: q.name, g: 0, dy: 0, r: 0, s: 1, obj, pre: { sea: q.sea }, ...spot(q.id, q.x, q.z) };
      const body = q.sheet ? standing(q.sheet, 0, q.tint) : this.piece(q);
      if (q.sheet) body.scale.multiplyScalar(q.big ?? 1);
      o.box = q.sheet ? box(0.45 * (q.big ?? 1), 1.95 * (q.big ?? 1)) : q.sea ? box(3, 7) : new THREE.Box3().setFromObject(body).expandByScalar(0.1);
      o.tag = label(q.name, q.sea ? '#ffb39a' : q.sheet ? '#cfe8ff' : '#ffe28a'); o.high = o.box.max.y + 0.5;
      obj.add(body, o.tag); this.root.add(obj); this.list.push(o); this.seat(o);
    }
  }
  clear() { for (const o of this.list) { o.tag.material.map.dispose(); o.tag.material.dispose(); } this.root.clear(); this.list = []; }
  piece(q) {
    const m = q.piece && (PIECE[q.piece]?.() ?? this.ed.map.prefabs.get(TOWN + q.piece)?.make()); if (m) return m;
    // chỗ không có hình riêng: cọc cờ; cướp biển thì phao cờ đỏ to cho dễ thấy
    const g = new THREE.Group(), k = q.sea ? 3 : 1, c = q.sea ? '#a8323a' : '#d8a53a';
    this.pole ??= new THREE.CylinderGeometry(0.05, 0.07, 2.2, 6).translate(0, 1.1, 0); this.flag ??= new THREE.PlaneGeometry(0.9, 0.55).translate(0.48, 1.85, 0);
    g.add(new THREE.Mesh(this.pole, new THREE.MeshLambertMaterial({ color: '#5d4630' })), new THREE.Mesh(this.flag, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })));
    g.scale.setScalar(k); return g;
  }
  seat(o) { o.obj.position.set(o.x, o.spot.sea ? -SEA : this.ed.ch.physics.groundAt(o.x, o.z, 4, 3) ?? 0, o.z); o.obj.updateMatrixWorld(true); }
  /** editor.js gọi mỗi khi x, z đổi (WorldMap.place). */
  place(o) {
    if (o.spot.sea) Object.assign(o, inSea(o.x, o.z, 30));
    Object.assign(o, { r: 0, s: 1, dy: 0 });
    moveSpot(o.spot.id, o.x - o.spot.x, o.z - o.spot.z); this.seat(o);
  }
  tick(gaze) {
    const { y } = this.ed.pos, k = Math.max(0.62, y / 24), far = 60 + y * 2.4;
    this.root.visible = !this.hide && !this.dim;
    for (const o of this.list) { o.obj.visible = Math.hypot(o.x - gaze.x, o.z - gaze.z) < far; o.tag.visible = y < 160 || !!o.spot.sea; o.tag.size(k); o.tag.position.y = o.high + k * 0.5; }
  }
  under(ray, bd, v) {
    if (this.hide) return null;
    const b = new THREE.Box3(); let best = null;
    for (const o of this.list) if (o.obj.visible && ray.intersectBox(b.copy(o.box).applyMatrix4(o.obj.matrixWorld), v)) { const d = v.distanceTo(ray.origin); if (d < bd) { bd = d; best = o; } }
    return best && { o: best, d: bd };
  }
}
