// Chặn đường theo cốt truyện: Kael chỉ sang được vùng (zones.js) đã mở. Đi bộ, lướt hay cưỡi ngựa đều dừng ở ranh giới; mỗi chỗ qua lại có lý do riêng:
// rào và lính ở phía bắc làng, cầu đá gãy phía tây làng, sương Blackmist, lính canh cầu, đá lở. Làm xong nhiệm vụ mở đường (roads.js) thì vật chắn được dọn đi.
// Chỉ chặn chiều đi tới vùng sau, nên bản lưu cũ đang đứng trong vùng chưa mở vẫn đi lại và trở về được.
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { model } from '../ch2/rooms.js';
import { Actor, dist } from './actor.js';
import { buildProp } from './props.js';
import { ROADS, mask, openZone, ready, setMask, setStep, step, zoneOpen } from './roads.js';
import { TOWN, buildTown } from './town.js';
import { MOBS } from './worldMap.js';
import { MIST_LINE, PASS, ZONES, zoneAt } from './zones.js';

const FAR = 150, FREE = 'tdbm_mo_het_vung';
/** Ô "Mở mọi vùng" của F2: chỉ để thử, nhớ theo trình duyệt chứ không vào bản lưu. */
export const roam = { get on() { try { return localStorage.getItem(FREE) === '1'; } catch { return false; } }, set on(v) { try { if (v) localStorage.setItem(FREE, '1'); else localStorage.removeItem(FREE); } catch { /* trình duyệt chặn lưu trữ */ } } };

const locked = (n) => !zoneOpen(n) && !roam.on;

const SOLDIER = 'Lính gác Aurelia', PORT = 'Lính Aethelport', DEG = Math.PI / 180;
export const GATE_SHEETS = ['guard1', 'guard2', 'smith', 'elder_f', 'elder_m', 'thrain', 'iron_guard'];
/** Kael chạm ranh giới giữa hai vùng, ở chỗ không có ai để nói. */
const WHY = {
  12: ['Cổng bắc còn đóng. Làng đang có chuyện, chưa đi đâu được.'], 13: ['Nhịp giữa cầu đã sập, bước nữa là rơi xuống sông.'],
  24: 'sương', 34: 'sương', 35: ['Lính Aurelia chặn hết các cây cầu qua Sông Gương.'], 36: ['Đá lở lấp kín đường sang miền tây. Phải chờ người dọn.'], 56: ['Đá lở lấp kín đường sang miền tây. Phải chờ người dọn.'], 67: ['Bên kia Sông Đen là đất quỷ. Chưa phải lúc.'],
};
const LOST = ['Sương đặc quánh. Kael đi một hồi lâu, rồi lại thấy mình ở đúng chỗ cũ.', 'Có tiếng lá xì xào như ai đang nói. Sương lại đưa Kael quay ra.', 'Rừng Blackmist không cho người lạ vào.'];

/** Người đứng canh: [id, tên, hình, x, z, vùng bị chặn, lời khi còn chặn, lời khi đã mở (không có thì người ấy rời đi)]. */
const GUARDS = [
  ['bắc 1', 'Lính gác cổng bắc', 'guard1', 62.8, -60.2, 2, ['Trưởng làng Maren ra lệnh đóng cổng bắc. Trong làng còn người mất tích, chưa ai được đi.', 'Đêm xuống lũ quái kéo ra đầy đồng. Lo cho xong chuyện trong làng đã.'], ['Cổng mở rồi. Đi đường cẩn thận.']],
  ['bắc 2', 'Lính gác trẻ', 'guard2', 69.2, -60.2, 2, ['Tôi cũng muốn ra ngoài kia lắm. Nhưng lệnh là lệnh.'], ['Chốt lính của trấn ở ngay phía trước đấy.']],
];
/** Chốt ở đầu cầu: [chỗ gần cây cầu, vùng bị chặn, vật chắn, người canh, cầu gãy nhịp giữa]. Vật chắn đứng ở đầu cầu phía vùng thấp hơn. */
const BRIDGES = [
  [92.5, 33.1, 3, ['tường ván'], '', true],
  [596, -558, 5, ['tường ván', 'cọc nhọn'], SOLDIER], [607, -631, 5, ['tường ván', 'cọc nhọn'], SOLDIER], [472, 84, 5, ['tường ván', 'cọc nhọn'], SOLDIER], [1028, -963, 5, ['tường ván', 'cọc nhọn'], SOLDIER], [1056, -975, 5, ['tường ván', 'cọc nhọn'], SOLDIER],
  [1302, -1521, 6, ['sạt lở 9']], [2661, -959, 7, ['tường ván', 'cọc nhọn'], PORT],
];
const ORDERS = { [SOLDIER]: ['Không có giấy của kinh đô thì không được qua cầu.', 'Vua Aldric lệnh phong toả Sông Gương. Quay lại trấn đi.'], [PORT]: ['Bên kia là đất quỷ. Chúng tôi đứng đây để không thứ gì sang được, cả hai chiều.', 'Không ai qua Sông Đen mà quay về cả.'] };
/** Dãy đá lấp chỗ hở: [x0, z0, x1, z1, vùng bị chặn]. */
const ROCKS = [[1184, PASS, 1264, PASS, 6], [1786, 8, 1786, 60, 6], [1294, -1612, 1294, -1650, 6], [2639, -1702, 2639, -1735, 7]];
/** Dải sương: [các điểm, vùng bị chặn]. */
const MISTS = [[MIST_LINE, 4], [[[177, -446], [184, -471], [188, -500]], 4], [[[287, -780], [293, -803], [296, -830]], 4], [[[404, -1420], [423, -1451], [430, -1500]], 4]];
/** Rào phía bắc làng, chừa cổng cho con đường. */
const FENCE = { z: -62, x0: 46, x1: 118, gate: 66, half: 2.6 };

/** Đồ của nhiệm vụ mở đường và cây cầu gãy nhịp giữa (cùng cỡ với cầu đá 7 trong town.js). */
const THINGS = {
  'cầu gãy': model((k) => {
    for (const e of [-1, 1]) {
      for (const [x, y, a] of [[3.05, 0.1, 0.12], [2.35, 0.24, 0.2], [1.7, 0.3, -0.06]]) { k.box('rock', e * x, y - 1.3, 0, 0.7, 1.4, 2.2, { rz: e * -a, t: 0.92 }); if (x > 2) for (const z of [-1, 1]) k.box('rock', e * x, y, z * 0.98, 0.7, 0.55, 0.28, { rz: e * -a, t: 0.98 }); }
      k.lump('rock', e * 1.25, -0.05, 0.4, 0.4, 0.34, 0.5, { rough: 0.6, seed: 3 + e, t: 0.85 }); k.lump('rock', e * 1.2, -0.15, -0.6, 0.45, 0.4, 0.4, { rough: 0.6, seed: 6 + e, t: 0.8 });
      for (const z of [-1, 1]) k.box('rock', e * 3.4, -0.4, z * 1.03, 0.44, 1.35, 0.44, { t: 1.05 });
    }
    for (const [x, z, r] of [[0.3, 0.3, 0.6], [-0.5, -0.5, 0.5], [0.1, 1.5, 0.42], [-0.3, -1.6, 0.4]]) k.lump('rock', x, -0.75, z, r, r * 0.8, r, { rough: 0.6, seed: r * 20, t: 0.75 });
  }),
  'đá hộc': model((k) => { for (const [x, y, z, a] of [[-0.45, 0, 0, 0.1], [0.45, 0, 0.05, -0.15], [0, 0, 0.55, 0.05], [0, 0.42, 0.15, 0.3]]) k.box('pale', x, y, z, 0.8, 0.42, 0.5, { ry: a, t: 0.95 }); }),
  'dây chão': model((k) => { for (let i = 0; i < 4; i++) k.lathe('#b99a62', 0, i * 0.13, 0, [[0.28, 0], [0.5, 0], [0.55, 0.07], [0.5, 0.14], [0.28, 0.14]], { n: 14, t: 0.8 + (i % 2) * 0.15 }); }),
  'hòm đinh': model((k) => { k.crate(0, 0, 0, 0.75, 0.2); for (let i = 0; i < 7; i++) k.box('#8d949c', -0.2 + (i % 4) * 0.13, 0.75, -0.12 + (i % 3) * 0.12, 0.05, 0.16, 0.05, { rz: (i % 3) - 1 }); }),
  'đèn tắt': model((k) => { k.box('rock', 0, 0, 0, 0.7, 0.3, 0.7, { t: 0.8 }); k.bar('log', [0, 0.3, 0], [0, 2, 0], 0.08); k.box('#3a3f46', 0, 1.95, 0, 0.42, 0.5, 0.42); k.lathe('#2b2f35', 0, 2.45, 0, [[0.36, 0], [0.05, 0.3]], { n: 4 }); }),
  'hòm ấn': model((k) => { k.box('plank', 0, 0, 0, 0.9, 0.42, 0.55, { grain: 1, t: 0.7 }); k.box('plank', 0, 0.42, 0, 0.94, 0.16, 0.6, { grain: 1, t: 0.85 }); k.box('#cfd8e0', 0, 0.3, 0.29, 0.2, 0.2, 0.05); }),
  'thùng nổ': model((k) => { k.lathe('#8d3b2c', 0, 0, 0, [[0.3, 0], [0.38, 0.35], [0.38, 0.55], [0.3, 0.9], [0, 0.9]], { n: 12 }); for (const y of [0.2, 0.66]) k.lathe('#3a3f46', 0, y, 0, [[0.38, 0], [0.4, 0.04], [0.38, 0.09]], { n: 12 }); k.bar('#d8c48a', [0, 0.9, 0], [0.12, 1.15, 0.05], 0.025); }),
  'ngòi nổ': model((k) => { for (const [x, z] of [[-0.45, 0], [0.45, 0.05], [0, -0.5]]) k.lathe('#8d3b2c', x, 0, z, [[0.3, 0], [0.38, 0.35], [0.38, 0.55], [0.3, 0.9], [0, 0.9]], { n: 12 }); k.bar('#d8c48a', [0, 0.9, 0], [0.5, 0.05, 1.4], 0.03); }),
  'cờ đen': model((k) => { k.bar('log', [0, 0, 0], [0, 3.1, 0], 0.07); k.slab('cloth', [[0.05, 0], [1.3, 0.12], [1.05, 0.5], [1.35, 0.95], [0.05, 1.1]], 0, 0.04, { y: 1.9, t: '#3a2348' }); k.lump('rock', 0, 0.05, 0, 0.4, 0.25, 0.4, { rough: 0.5, t: 0.7 }); }),
};

const box = (x, z, ry, w, d, h = 3) => ({ inv: new THREE.Matrix4().makeRotationY(ry).setPosition(x, h / 2, z).invert(), half: { x: w / 2, y: h / 2 + 1, z: d / 2 } });
const kits = new Map();
const prop = (id) => { if (THINGS[id]) return THINGS[id](); if (!kits.has(id)) kits.set(id, buildTown(TOWN + id) ?? buildProp(TOWN + id)); return kits.get(id).make(); };

/** Một dải sương: nhiều cụm mờ chồng lên nhau, trôi rất chậm. */
class Mist {
  constructor(line, tex) {
    const at = [];
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2.6), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < n; k++) for (const s of [-6, -2, 2, 6]) { const r = (q) => { const v = Math.sin((i * 71 + k * 13 + s) * q) * 43758.5; return v - Math.floor(v); }, t = (k + r(1.7)) / n, o = s + (r(2.3) - 0.5) * 4; at.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + nz * o, 7 + r(3.1) * 5, r(4.7) * 6.28]); } }
    this.at = at; this.m = new THREE.Matrix4();
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.55).translate(0, 0.2, 0).rotateX(-0.35), new THREE.MeshLambertMaterial({ map: tex, color: '#dfe8ea', transparent: true, opacity: 0.34, depthWrite: false, fog: true }), at.length);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.t = 0; this.update(0);
  }
  update(dt) { this.t += dt; this.at.forEach(([x, z, s, p], i) => { this.mesh.setMatrixAt(i, this.m.makeScale(s, s, 1).setPosition(x + Math.sin(this.t * 0.22 + p) * 1.6, 0.4 + Math.sin(this.t * 0.3 + p * 2) * 0.25, z)); }); this.mesh.instanceMatrix.needsUpdate = true; }
}
function puff() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128;
  for (let i = 0; i < 26; i++) { const r = 14 + ((i * 37) % 22), a = i * 2.4, d = (i / 26) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.8, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Gates {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.walls = []; this.foes = []; this.hit = null; this.quiet = 0; this.turn = 0; this.seen = null; this.live = false;
    this.root = new THREE.Group(); this.root.name = 'chỗ chặn đường'; ch.world.zoneGroup('').add(this.root);
    this.people = []; this.hidden = []; this.zoneAt = zoneAt;
    this.pin = model((k) => { k.lathe('gilt', 0, 0, 0, [[0, 0], [0.2, 0.32], [0, 0.72]], { n: 4 }); })(); this.pin.scale.setScalar(0.8); this.pin.visible = false; ch.scene.add(this.pin);
    ch.host._player.border = (x, z) => this.stops(x, z);
  }
  /** Vật chắn cho physics; người đang ở phía trong chỗ chặn (bản lưu cũ) thì đi xuyên qua để về được. */
  get boxes() { const p = this.h._player.position, here = zoneAt(p.x, p.z); return this.walls.filter((w) => !(w.n <= here)); }
  /** Bước tới (x, z) có phải là sang một vùng còn khoá không. */
  stops(x, z) {
    if (!this.h.OUTDOOR_ZONES.includes(this.h._cur_zone)) return false;
    const p = this.h._player.position, to = zoneAt(x, z), from = zoneAt(p.x, p.z);
    if (to <= from || !locked(to)) return false;
    this.hit = { from, to, x, z }; return true;
  }
  /** Chỗ (x, z) có nằm trong vùng còn khoá không (biển dịch chuyển hỏi). */
  shut(x, z) { return locked(zoneAt(x, z)); }

  // ------------------------------------------------------------ dựng
  sign() { return [2, 3, 4, 5, 6, 7].map((n) => `${+locked(n)}${step(n)}.${mask(n)}${+(n > 2 && ready(n))}`).join() + this.ch.map.objects.length; }
  ground(x, z) { return this.ch.physics.groundAt(x, z, 3, 3) ?? 0; }
  put(id, x, z, ry, w, d, s = 1, n = 0) {
    const m = prop(id); m.position.set(x, this.ground(x, z), z); m.rotation.y = ry; m.scale.setScalar(s);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.root.add(m); (this.bits ??= []).push(m);
    if (w) this.walls.push(Object.assign(box(x, z, ry, w, d), { n }));
    return m;
  }
  build(sign) {
    const own = this.ch.physics.boxes.splice(0);      // đo mặt đất thì không tính các vật chắn
    this.built = sign; this.root.clear(); this.walls = []; this.bits = []; this.fogs = []; this.spots = [];
    for (const o of this.hidden) o.obj.visible = true;
    this.hidden = [];
    for (const a of this.people) a.free();
    this.people = [];
    const man = (name, sheet, x, z, say, face = [0, 1]) => { const a = new Actor(this.h, { name, sheet, x, z }); a.look({ x: x + face[0], z: z + face[1] }); a.say = say; a.n = 0; this.people.push(a); return a; };
    for (const [, name, sheet, x, z, n, no, yes] of GUARDS) { const say = locked(n) ? no : yes; if (say) man(name, sheet, x, z, say); }
    // rào bắc làng: rào còn đó khi cổng đã mở
    const F = FENCE;
    for (const [a, b] of [[F.x0, F.gate - F.half], [F.gate + F.half, F.x1]]) { const n = Math.round((b - a) / 4), s = (b - a) / n / 4; for (let i = 0; i < n; i++) { const m = this.put('tường cọc', a + (i + 0.5) * 4 * s, F.z, 0); m.scale.x = s; m.scale.y = 0.72; } this.walls.push(box((a + b) / 2, F.z, 0, b - a, 0.5)); }
    this.put('cổng gỗ', F.gate, F.z, 0);
    if (locked(2)) { this.put('tường ván', F.gate, F.z + 0.2, 0, 5.2, 0.4, 1, 2).scale.y = 0.62; this.put('đuốc', F.gate - 3.6, F.z + 1.4, 0); this.put('đuốc', F.gate + 3.6, F.z + 1.4, 0); }
    // chốt ở đầu cầu; cầu bị xoá bằng F2 thì thôi, dưới sông vẫn không qua được
    for (const [bx, bz, n, stuff, who, broken] of BRIDGES) {
      if (!locked(n)) continue;
      const o = this.ch.map.objects.filter((q) => /cầu (đá|gỗ)/.test(q.p) && dist(q, { x: bx, z: bz }) < 25).sort((a, b) => dist(a, { x: bx, z: bz }) - dist(b, { x: bx, z: bz }))[0];
      if (!o) continue;
      if (broken && o.obj) { o.obj.visible = false; this.hidden.push(o); const m = prop('cầu gãy'); m.position.set(o.x, o.obj.position.y, o.z); m.rotation.y = o.r * DEG; m.scale.setScalar(o.s ?? 1); this.root.add(m); this.bits.push(m); }
      const a = o.r * DEG, s = o.s ?? 1, dx = Math.cos(a), dz = -Math.sin(a), k = zoneAt(o.x + dx * 9 * s, o.z + dz * 9 * s) === n ? -1 : 1, spot = (d, side = 0) => [o.x + dx * k * d - dz * side, o.z + dz * k * d + dx * side];
      const [w0, w1] = stuff, wide = 4.2 * s, L = 3.7 * s;
      this.put(w0, ...spot(L + 0.6), a + Math.PI / 2, wide, 0.8, 1, n);
      if (w1) this.put(w1, ...spot(L + 2.2), a + Math.PI / 2);
      if (who) for (const e of [-1, 1]) { const [x, z] = spot(L + 3.8, e * 2.2 * s); man(who, e < 0 ? 'guard1' : 'guard2', x, z, ORDERS[who], [dx * k, dz * k]).gate = n; }
    }
    for (const [x0, z0, x1, z1, n] of ROCKS) if (locked(n)) { const L = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(L / 8.4), ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < k; i++) this.put(i % 3 === 1 ? 'sạt lở 9' : 'dãy đá 8', x0 + ((x1 - x0) * (i + 0.5)) / k, z0 + ((z1 - z0) * (i + 0.5)) / k, ry); this.walls.push(Object.assign(box((x0 + x1) / 2, (z0 + z1) / 2, ry, L, 1.2, 60), { n })); }
    for (const [line, n] of MISTS) if (locked(n)) { const m = new Mist(line, this.tex ??= puff()); m.line = line; this.root.add(m.mesh); this.fogs.push(m); }
    // nhiệm vụ mở đường: người giao việc và các vật của bước đang làm (vật đã làm xong ở lại nếu có hình khi xong)
    for (const r of ROADS) {
      const g = r.giver, { x, z } = this.land(g.x, g.z), a = man(g.name, g.sheet, x, z, [], r.n === 3 ? [-1, 0] : [0, 1]), k = step(r.n); a.road = r;
      if (zoneOpen(r.n)) { for (const s of r.steps) for (const q of s.pick ?? []) if (q.after) { const p = this.land(q.x, q.z); this.put(q.after, p.x, p.z, 0); } continue; }
      (r.steps[k - 1]?.pick ?? []).forEach((q, i) => { const p = this.land(q.x, q.z), did = mask(r.n) & (1 << i), id = did ? q.after : q.piece; if (id) this.put(id, p.x, p.z, 0); if (q.camp) for (const [t, dx, dz] of [['lửa trại', 0, 3], ['lều lính', -4.5, -2], ['chồng hòm', 3.5, -1.5]]) this.put(t, p.x + dx, p.z + dz, 0); if (!did) this.spots.push({ ...q, ...p, y: this.ground(p.x, p.z), i, r }); });
    }
    this.ch.physics.boxes.push(...own);
    this.root.updateMatrixWorld(true);
  }

  /** Chỗ đứng được gần (x, z) nhất, không ở dưới nước. */
  land(x, z) { return this.ch.ch2.land(x, z); }

  // ------------------------------------------------------------ nhiệm vụ mở đường
  /** Nói chuyện với người giao việc. */
  async talk(a) {
    const { road: r } = a, { h } = this, k = step(r.n), s = r.steps[k - 1], line = (t) => h._say([[r.giver.name, t]]);
    if (zoneOpen(r.n)) return line(r.after);
    if (!ready(r.n)) return line(r.wait[a.n++ % r.wait.length]);
    if (!k) { await h._say(r.ask); setStep(r.n, 1); h._toast(`Nhận nhiệm vụ: ${r.name}`); h._sync_hud(); return undefined; }
    if (!s.talk) return line(r.busy);
    await h._say(s.say);
    if (s.give) S.give_item(s.give);
    return this.next(r);
  }
  /** Chạm vào một vật của nhiệm vụ. */
  async pick(q) {
    if (this.foes.some((f) => f.q === q.piece + q.x && !f.node.dead)) { this.h._toast('Còn quái quanh đây, hạ hết đã.'); return; }
    const { r } = q, m = mask(r.n) | (1 << q.i);
    this.h._play_sfx('clang', -12, 1.3); this.h._toast(q.note);
    if (m === 2 ** r.steps[step(r.n) - 1].pick.length - 1) await this.next(r); else setMask(r.n, m);
    this.h._sync_hud();
  }
  /** Sang bước sau; hết bước thì mở vùng. */
  async next(r) {
    const { h } = this;
    if (step(r.n) < r.steps.length) { setStep(r.n, step(r.n) + 1); h._sync_hud(); return; }
    const fade = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished;
    this.live = h._cinematic_lock = true;
    try {
      if (r.end === 'nổ') { await fade(0, 0.9); h._play_sfx('clang', 0, 0.3); h._flash(new Color(1, 0.9, 0.7, 1), 1.1); openZone(r.n); }
      else if (r.end === 'đen') { await fade(1, 0.6); openZone(r.n); await fade(1, 0.5); await fade(0, 0.8); }
      else openZone(r.n);
    } finally { this.live = h._cinematic_lock = false; }
    S.add_gold(r.pay); h._toast(`Xong nhiệm vụ: ${r.name}, +${r.pay} vàng`); h._sync_hud();
  }
  /** Quái canh vật nhiệm vụ: Kael tới gần thì ra, đi xa thì cất. */
  guard(pos) {
    const h = this.h, zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], list = h._side._enemies;
    for (const q of this.spots) {
      const id = q.piece + q.x; if (!q.foes || dist(q, pos) > 24 || this.foes.some((f) => f.q === id)) continue;
      for (const [kind, dx, dz] of q.foes) {
        const k = MOBS[kind], { x, z } = this.land(q.x + dx, q.z + dz);
        const node = h._side._spawn_enemy(zone, 'mở đường', new Dict({ display_name: k.name, sheet_path: `res://assets/anim8/${k.sheet}.png`, tint: new Color(...(k.tint ?? [1, 1, 1])), max_hp: k.hp, dmg: k.dmg, speed: k.speed, aggro: 11, gold_drop: k.gold, px: k.px ?? 0.035, bar_color: new Color(...k.bar), leash: 26, bounds: new Rect2(x - o.x - 26, z - o.z - 26, 52, 52) }), new Vector3(x - o.x, this.ground(x, z), z - o.z));
        this.foes.push({ q: id, x: q.x, z: q.z, node, row: list[list.length - 1] });
      }
    }
    for (const f of this.foes) if (!f.node.dead) { const p = f.node.global_position, y = this.ch.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y; f.row.zone = zone; }
    for (const f of [...this.foes]) if (dist(f, pos) > 60) this.drop(f);
  }
  drop(f) { const l = this.h._side._enemies, i = l.indexOf(f.row); if (i >= 0) l.splice(i, 1); f.node.queue_free(); this.foes.splice(this.foes.indexOf(f), 1); }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null; this.root.visible = out;
    if (this.live) busy = true;
    const sg = this.sign(); if (sg !== this.built) this.build(sg);
    for (const m of this.bits) m.visible = dist(m.position, pos) < FAR;
    for (const f of this.fogs) { f.mesh.visible = f.line.some((q, i) => i && Math.min(pos.x - Math.min(q[0], f.line[i - 1][0]), Math.max(q[0], f.line[i - 1][0]) - pos.x) > -FAR && Math.min(pos.z - Math.min(q[1], f.line[i - 1][1]), Math.max(q[1], f.line[i - 1][1]) - pos.z) > -FAR); if (f.mesh.visible && dt) f.update(dt); }
    let best = 2.4, goal = null, gd = 62;
    const mark = (x, y, z, d) => { if (d < gd) { gd = d; goal = [x, y, z]; } };
    for (const a of this.people) {
      const d = dist(a, pos), on = out && d < 62;
      if (on && d < 3) a.look(pos);
      a.draw(dt, on);
      const s = a.road && step(a.road.n), want = a.road ? !zoneOpen(a.road.n) && ready(a.road.n) && (!s || a.road.steps[s - 1].talk) : this.papers(a);
      if (on && want) mark(a.x, a.y + 2.6, a.z, d);
      if (on && d < best) { best = d; this.near = { x: a.x, y: a.y + 2.05, z: a.z, text: 'Nói chuyện', act: () => (want && a.gate ? this.show(a) : a.road ? this.talk(a) : this.h._say([[a.name, a.say[a.n++ % a.say.length]]])) }; }
    }
    if (out) for (const q of this.spots) { const d = dist(q, pos); mark(q.x, q.y + 1.7, q.z, d); if (d < best) { best = d; this.near = { x: q.x, y: q.y + 1.3, z: q.z, text: q.text, act: () => this.pick(q) }; } }
    this.pin.visible = !!goal && !busy;
    if (goal) { const t = this.ch.g.time; this.pin.position.set(goal[0], goal[1] + Math.sin(t * 3) * 0.1, goal[2]); this.pin.rotation.y = t * 2; }
    if (dt && out) { this.guard(pos); for (const r of ROADS) { const k = step(r.n), s = r.steps[k - 1]; if (s?.has && !zoneOpen(r.n) && S.has_item(s.has)) this.next(r); } }
    if (busy) this.near = null;
    this.quiet -= dt;
    const { hit } = this; this.hit = null;
    if (hit && dt && !busy && out && this.quiet <= 0) this.refuse(hit, pos);
    if (dt && !busy && out) this.news();
  }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.ch.realm.project(n.x, n.y, n.z), n.text); }
  act() { this.near?.act(); }
  /** Lính ở chốt a đang chờ xem giấy của Kael. */
  papers(a) { const r = a.gate && ROADS.find((q) => q.n === a.gate); return !!r && !zoneOpen(r.n) && !!r.steps[step(r.n) - 1]?.guard; }
  async show(a) { const r = ROADS.find((q) => q.n === a.gate); await this.h._say([[a.name, r.steps[step(r.n) - 1].say]]); await this.next(r); }

  /** Báo khi cốt truyện vừa mở một vùng. */
  news() {
    const list = [2, 3, 4, 5, 6, 7].filter(zoneOpen), k = list.join();
    if (this.seen === null) { this.seen = k; return; }
    if (this.seen === k) return;
    const old = this.seen.split(','); this.seen = k;
    for (const n of list) if (!old.includes(String(n))) this.h._toast(`Đường mới đã mở: ${ZONES[n]}.`);
  }
  refuse({ from, to }, pos) {
    const why = WHY[Math.min(from, to) * 10 + Math.max(from, to)] ?? ['Chưa phải lúc đi về phía đó.'];
    if (why === 'sương') { this.lose(pos); return; }
    this.quiet = 6; this.h._toast(why[0]);
  }
  /** Lạc trong sương: màn hình mờ trắng rồi Kael thấy mình đang đi ngược trở ra. */
  async lose(pos) {
    const { h, ch } = this, p = h._player, from = zoneAt(pos.x, pos.z), ride = ch.horses.riding;
    this.quiet = 2; h._cinematic_lock = true; ch.g.keys.clear();
    const c = h._fade_rect.color, was = [c.r, c.g, c.b]; [c.r, c.g, c.b] = [0.86, 0.91, 0.92];
    try {
      h._play_sfx('glitch', -18, 0.6);
      await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.7).finished;
      const to = this.out(pos, from);
      p.position.x = to.x; p.position.z = to.z; p.position.y = this.ground(to.x, to.z) + 0.05; p.velocity.x = p.velocity.y = p.velocity.z = 0;
      const f = new Vector2(to.dx, to.dz); h._p_facing_vec = f; h._p_dir_idx = h._vec_to_dir8(f);
      if (ride?.on) { ride.v = 0; ride.a = Math.atan2(to.dz, to.dx); }
      h._cam_target = h._compute_cam_desired();
      await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.9).finished;
    } finally { h._cinematic_lock = false; [c.r, c.g, c.b] = was; }
    h._toast(LOST[this.turn++ % LOST.length]);
  }
  /** Chỗ đứng được, cách mép sương chừng 13 m, còn trong vùng from; dx, dz: hướng đi ra. */
  out(pos, from) {
    const ph = this.ch.physics, keep = ph.curY;
    let best = null, m = -1;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12, dx = Math.cos(a), dz = Math.sin(a), x = pos.x + dx * 13, z = pos.z + dz * 13;
      if (zoneAt(x, z) !== from) continue;
      let room = 14; for (let k = 0; k < 8; k++) { const c = (k * Math.PI) / 4; let d = 2; while (d < room && zoneAt(x + Math.cos(c) * d, z + Math.sin(c) * d) === from) d += 2; room = Math.min(room, d); }      // càng xa ranh giới càng tốt
      const y = ph.groundAt(x, z, 3, 3);
      if (y === null || y < -0.5) continue;
      ph.curY = y; if (ph.blocked({ x, y: z })) continue;
      if (room > m) { m = room; best = { x, z, dx, dz }; }
    }
    ph.curY = keep;
    return best ?? { x: pos.x, z: pos.z, dx: 0, dz: 1 };
  }
  dispose() { for (const f of [...this.foes]) this.drop(f); for (const a of this.people) a.free(); this.pin.removeFromParent(); this.root.removeFromParent(); }
}
