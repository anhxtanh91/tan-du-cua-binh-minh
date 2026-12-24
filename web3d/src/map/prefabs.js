// Kho vật thể của chế độ xây dựng: lấy nhà, giếng, đèn, cây, đá… từ chính thế giới đã nướng.
// Tên nút trong bake đổi mỗi lần nướng lại, nên vật có sẵn được gọi bằng vùng + vị trí + số mảnh ("village|-6|1.4|-10.6|17").
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeGeo, entKey, xfMatrix } from '../bake.js';

// nền đất, bậc thang, suối… không phải vật rời
const FIXED = /^(ground|shelf|stairs|CreekBanks|HaldorStream|WestSpring|stream|ground_body)/;
const OUTDOOR = new Set(['', 'village', 'woods', 'grove', 'well', 'camp', 'wagon', 'cliff', 'den']);

export class Prefabs {
  constructor(world, physics) {
    this.w = world;
    this.ents = new Map();
    this.cache = new Map();
    this.sprites = new Map();   // ảnh -> node mẫu
    for (const n of world.d.nodes) {
      if (!OUTDOOR.has(n.zone) || n.live !== undefined || n.path.startsWith('Kael3D') || n.t === 'multi') continue;
      const k = entKey(n), name = k.split('/')[1] ?? k;
      if (FIXED.test(name)) continue;
      if (n.t !== 'col' && (n.hidden || n.actor)) continue;
      let e = this.ents.get(k);
      if (!e) this.ents.set(k, e = { key: k, zone: n.zone, nodes: [], cols: [], parts: world.parts.get(k) || [] });
      if (n.t === 'col') { if (n.body === 'StaticBody3D') e.cols.push(n); } else e.nodes.push(n);
      if (n.t === 'sprite' && typeof n.tex === 'string') {
        const s = this.sprites.get(n.tex);
        if (!s) this.sprites.set(n.tex, { list: [n] }); else s.list.push(n);
      }
    }
    const colIx = new Map(physics.colliders.map(({ n }, i) => [n, i]));
    for (const [k, e] of this.ents) {
      if (!e.parts.length) { this.ents.delete(k); continue; }
      const box = e.box = new THREE.Box3();
      for (const p of e.parts) box.union(p.box);
      const s = box.getSize(new THREE.Vector3());
      if (s.x > 22 || s.z > 22 || s.y < 0.06) { this.ents.delete(k); continue; }
      e.colIx = e.cols.map((n) => colIx.get(n)).filter((i) => i !== undefined);
      e.sprite = e.nodes.length === 1 && e.nodes[0].t === 'sprite' ? e.nodes[0] : null;
      const c = e.sprite ? new THREE.Vector3(...e.sprite.xf.slice(9)) : new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
      e.at = c;
      const r = (v) => String(Math.round(v * 10) / 10);
      e.ref = [e.zone, r(c.x), r(c.y), r(c.z), e.nodes.length].join('|');
    }
    // cỡ thường gặp của mỗi loại cây, đá
    for (const s of this.sprites.values()) { s.list.sort((a, b) => a.px * a.xf[4] - b.px * b.xf[4]); s.node = s.list[s.list.length >> 1]; }
  }

  /** Vật có sẵn theo ref; chấp nhận lệch vị trí nhỏ sau khi nướng lại. */
  find(ref) {
    if (!this.byRef) this.byRef = new Map([...this.ents.values()].map((e) => [e.ref, e]));
    const hit = this.byRef.get(ref);
    if (hit) return hit;
    const [zone, x, y, z, n] = ref.split('|');
    let best = null, bd = 0.6;
    for (const e of this.ents.values()) {
      if (e.zone !== zone || e.nodes.length !== +n) continue;
      const d = Math.hypot(e.at.x - x, e.at.y - y, e.at.z - z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  /** Ẩn / hiện một vật có sẵn cùng va chạm của nó. */
  setHidden(e, off, physics) {
    if (!!e.off === off) return;
    e.off = off;
    const M = new THREE.Matrix4();
    for (const p of e.parts) {
      if (p.im) {
        if (off) { p.im.getMatrixAt(p.i, M); p.M = M.clone(); p.im.setMatrixAt(p.i, new THREE.Matrix4().makeScale(0, 0, 0)); } else p.im.setMatrixAt(p.i, p.M);
        p.im.instanceMatrix.needsUpdate = true;
      } else if (p.obj) p.obj.visible = !off;
      else {
        const a = p.m.geometry.attributes.position;
        if (off) { p.old = a.array.slice(p.at * 3, (p.at + p.c) * 3); a.array.fill(0, p.at * 3, (p.at + p.c) * 3); } else a.array.set(p.old, p.at * 3);
        a.needsUpdate = true;
      }
    }
    for (const l of this.w.lights) if (e.nodes.includes(l.n)) l.off = off;
    physics.setRemoved(e.colIx, off);
  }

  /** Mẫu để đặt: {make() -> Object3D, cols: [{n, M}], lights, box, sprite}. id: "spr:ảnh", "rào:ref+ref…" hoặc ref của vật có sẵn. */
  get(id) {
    if (this.cache.has(id)) return this.cache.get(id);
    let nodes, cols, at, sprite = false, span = 0;
    if (id.startsWith('spr:')) {
      const s = this.sprites.get(id.slice(4));
      if (!s) { this.cache.set(id, null); return null; }
      const owner = s.list.map((n) => this.ents.get(entKey(n))).find((e) => e?.sprite && e.colIx.length);
      const n = owner?.sprite ?? s.node;
      nodes = [n]; cols = owner?.cols ?? []; at = new THREE.Vector3(...n.xf.slice(9)); sprite = true;
    } else if (id.startsWith('rào:')) {
      const list = id.slice(4).split('+').map((q) => this.find(q));
      if (list.some((e) => !e)) { this.cache.set(id, null); return null; }
      const b = new THREE.Box3();
      for (const e of list) b.union(e.box);
      nodes = list.flatMap((e) => e.nodes);
      at = b.getCenter(new THREE.Vector3()).setY(b.min.y + 0.02);
      span = b.max.x - b.min.x - 0.11;            // từ tim cọc đầu tới tim cọc cuối
      cols = [{ box: [span, 1.2, 0.16], xf: [1, 0, 0, 0, 1, 0, 0, 0, 1, at.x, at.y + 0.6, at.z] }];
    } else {
      const e = this.find(id);
      if (!e) { this.cache.set(id, null); return null; }
      ({ nodes, cols, at } = e); sprite = !!e.sprite;
    }
    const inv = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z), local = (n) => xfMatrix(n.xf).premultiply(inv);
    const groups = new Map(), loose = [], lights = [], box = new THREE.Box3();
    for (const n of nodes) {
      if (n.t === 'omni') { lights.push({ n, p: new THREE.Vector3().setFromMatrixPosition(local(n)) }); continue; }
      const o = n.t === 'mesh' ? this.w.buildMesh(n) : this.w.buildSprite(n);
      if (!o) continue;
      o.matrixAutoUpdate = false;
      o.matrix.copy(local(n));
      o.updateMatrixWorld(true);
      box.expandByObject(o);
      o.traverse((m) => {
        if (!m.isMesh) return;
        if (sprite || m.material.transparent || m.material.isShaderMaterial || !m.geometry.index) { loose.push(m); return; }
        const k = `${m.material.uuid}|${m.castShadow}|${Object.keys(m.geometry.attributes).sort()}`;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(m);
      });
    }
    const meshes = [];
    for (const list of groups.values()) meshes.push({ g: list.length > 1 ? mergeGeometries(list.map(bakeGeo)) : bakeGeo(list[0]), src: list[0], M: null });
    for (const m of loose) meshes.push({ g: m.geometry, src: m, M: m.matrixWorld.clone() });
    const make = () => {
      const grp = new THREE.Group();
      for (const { g, src, M } of meshes) {
        const m = new THREE.Mesh(g, src.material);
        m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder;
        if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial;
        if (M) { m.matrixAutoUpdate = false; m.matrix.copy(M); }
        grp.add(m);
      }
      return grp;
    };
    const p = { make, sprite, span, lights, box, cols: cols.map((n) => ({ n, M: local(n) })) };
    this.cache.set(id, p);
    return p;
  }
}
