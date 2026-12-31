// Kho vật thể của chế độ xây dựng: lấy nhà, giếng, đèn, cây, đá… từ chính thế giới đã nướng.
// Tên nút trong bake đổi mỗi lần nướng lại, nên vật có sẵn được gọi bằng vùng + vị trí + số mảnh ("village|-6|1.4|-10.6|17").
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildFall, fitFall, isFall } from './falls.js';
import { flipX } from './flip.js';
import { buildProp } from './props.js';
import { FOG, PERSON, buildFog, buildPerson } from './gateKit.js';
import { buildIsle, isIsle, parseIsle } from '../sea/islands.js';
import { TOWN, buildTown } from './town.js';
import { bakeGeo, entKey, xfMatrix } from '../bake.js';

// nền đất, bậc thang, suối… không phải vật rời
/** Ảnh cây thân gỗ (có thân chặn người) và bán kính thân. */
// Cây cỏ cũ được lưu bằng tọa độ thay vì mã ảnh. Chỉ thay các mẫu thất lạc này, giữ nguyên vị trí.
const legacyPlants = new Set([
  '|120.9|0|-176.6|1', '|124.4|0|-171.7|1', '|127.4|0|-175.1|1',
  '|112.5|0|-173.8|1', '|128|0|-172.4|1', '|129.4|0|-169.5|1',
  '|4.9|0|-140.7|1', '|7.8|0|-144.2|1', '|8.2|0|-141.2|1',
  '|13|0|-152.4|1', '|13.4|0|-157.4|1', '|19.2|0|-168.8|1',
  '|22.4|0|-135.6|1', '|21.3|0|-138|1', '|23.9|0|-139.7|1',
  '|28.2|0|-141.9|1', '|31.9|0|-142.9|1', '|-162.3|0|-54.1|1',
  '|-160.2|0|-54.2|1',
]);
export const ELDERS = [0, 1, 2].map(i => `hd2d/octo/elder_${i}.png`);
export const TREE = /pine|tree|cherry|elder_/, TRUNK = 0.32;
const FIXED = /^(ground|shelf|stairs|CreekBanks|HaldorStream|WestSpring|stream|ground_body)/;
const OUTDOOR = new Set(['', 'village', 'woods', 'grove', 'well', 'camp', 'wagon', 'cliff', 'den']);

/** Đảo ngoài khơi (sea/islands.js) dựng theo toạ độ biển nên lật x lại cho bản đồ. make(r): r là góc xoay trên bản đồ (độ). */
function isleOf(id) {
  const s = parseIsle(id), R = s.r * 1.2, Z = R * Math.max(1, s.flat);
  const make = (r = 0) => { const g = new THREE.Group(), q = buildIsle({ ...s, a: (-r * Math.PI) / 180 }); q.scale.x = -1; g.add(q); g.userData.free = q.userData.free; return g; };
  return { make, cols: [], lights: [], isle: true, box: new THREE.Box3(new THREE.Vector3(-Z, -1, -Z), new THREE.Vector3(Z, { cliff: 14, palm: 8, rock: 5 }[s.kind], Z)) };
}

export class Prefabs {
  constructor(world, physics) {
    this.w = world;
    this.ents = new Map();
    this.cache = new Map();
    this.wild = new Map();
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
    this.colliders = physics.colliders;
    for (const e of this.ents.values()) {
      e.box = new THREE.Box3();
      for (const p of e.parts) e.box.union(p.box);
      e.colIx = e.cols.map((n) => colIx.get(n)).filter((i) => i !== undefined);
    }
    this.pieces = [];     // mảnh lẻ đã gom vào nhóm: chỉ còn gọi được bằng ref
    const groups = this.bundle();
    for (const g of groups) { for (const e of g.of) { this.ents.delete(e.key); if (e.parts.length) this.pieces.push(e); } this.ents.set(g.key, g); }
    for (const [k, e] of [...this.ents, ...this.pieces.map((q) => [null, q])]) {
      if (!e.parts.length) { this.ents.delete(k); continue; }
      const box = e.box, s = box.getSize(new THREE.Vector3());
      if (!e.of && (s.x > 22 || s.z > 22 || s.y < 0.06)) { this.ents.delete(k); continue; }
      e.sprite = e.nodes.length === 1 && e.nodes[0].t === 'sprite' ? e.nodes[0] : null;
      const c = e.sprite ? new THREE.Vector3(...e.sprite.xf.slice(9)) : new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
      e.at = c;
      const r = (v) => String(Math.round(v * 10) / 10);
      e.ref = [e.zone, r(e.nodes[0]?.mir ? flipX(c.x) : c.x), r(c.y), r(c.z), e.nodes.length].join('|');
    }
    // bia vuông của nghĩa trang: thay bằng mộ đá đặt trên bản đồ (graveyard.js)
    const yard = [...this.ents.values()].find((e) => e.ref === 'village|22|0|43|61'), low = (n) => n.xf[10] > 0.37 && n.xf[10] < 0.39;
    if (yard) {
      const stones = yard.parts.filter((p) => { const s = p.box.getSize(new THREE.Vector3()); return s.x < 1 && s.z < 1 && s.y > 0.6 && s.y < 0.9; }), cols = yard.colIx.filter((i) => low(physics.colliders[i].n));
      this.setHidden({ parts: stones, nodes: [], colIx: cols }, true, physics);
      yard.parts = yard.parts.filter((p) => !stones.includes(p)); yard.colIx = yard.colIx.filter((i) => !cols.includes(i));
      yard.nodes = yard.nodes.filter((n) => !low(n)); yard.cols = yard.cols.filter((n) => !low(n));
    }
    // cây mọc trên đồi đi theo đồi
    const hills = groups.filter((g) => g.hill);
    for (const e of this.ents.values()) {
      if (!e.sprite) continue;
      const { x, y, z } = e.at, on = (b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z;
      hills.find((g) => on(g.box) && y > g.box.min.y + 0.5 && g.of.some((q) => on(q.box) && Math.abs(q.box.max.y - y) < 0.35))?.kids.push(e);
    }
    // cỡ thường gặp của mỗi loại cây, đá
    for (const s of this.sprites.values()) { s.list.sort((a, b) => a.px * a.xf[4] - b.px * b.xf[4]); s.node = s.list[s.list.length >> 1]; }
    const pine = this.sprites.get('hd2d/octo/pine_1.png')?.node;
    if (pine) for (const tex of ELDERS) {
      const node = { ...pine, tex, mo: -1, off: [0, 248], px: 0.016 };
      this.sprites.set(tex, { node, list: [] });
    }
  }

  /**
   * Gom mảnh rời của cùng một vật để chọn, dời, xoá nguyên khối: một nhịp rào (cọc và thanh liền nhau trong bản nướng, khép bằng
   * khối va chạm), một quả đồi nhiều tầng (mỗi khối là vách, mép cỏ, mặt cỏ cùng gốc toạ độ), thác nước trong rừng.
   */
  bundle() {
    const out = [], falls = [], touch = new THREE.Box3(), c = new THREE.Vector3();
    let hill = null, last = null, run = [];
    const col = (n) => new THREE.Box3(new THREE.Vector3(...n.box).multiplyScalar(-0.5), new THREE.Vector3(...n.box).multiplyScalar(0.5)).applyMatrix4(xfMatrix(n.xf)).expandByScalar(0.15);
    for (const e of this.ents.values()) {
      const n = e.nodes[0], o = n?.xf.slice(9), lone = e.nodes.length === 1 && n.t === 'mesh' && n.path.split('/').length === 2;
      if (lone && /\/(waterfall|mist_)/.test(n.path)) { falls.push(e); continue; }
      if (lone && n.groups?.includes('occluder_terrain') && n.meta?.occ_shape) {
        e.box.getCenter(c);
        const main = hill?.of[0].box, up = hill && o[1] > hill.y + 0.1, on = main && c.x > main.min.x && c.x < main.max.x && c.z > main.min.z && c.z < main.max.z;
        if (on && (up || !hill.tall)) { hill.of.push(e); hill.tall ||= up; } else out.push(hill = { of: [e], y: o[1], hill: true, tall: false });
        last = o; run = [];
        continue;
      }
      if (lone && last && o.every((v, i) => Math.abs(v - last[i]) < 0.01)) { hill.of.push(e); continue; }
      last = null;
      if (n?.t !== 'mesh') hill = null;
      if (!n && e.cols.length === 1 && e.cols[0].box) {
        touch.copy(col(e.cols[0]));
        const mine = run.filter((q) => touch.containsBox(q.box) || touch.intersectsBox(q.box));
        if (mine.length > 2) out.push({ of: [...mine, e] });
        run = [];
      } else if (lone && Math.min(...e.box.getSize(c).toArray()) < 0.2) { if (run.length && (run[0].nodes[0].mo !== n.mo || run[0].zone !== e.zone)) run = []; run.push(e); } else run = [];
    }
    if (falls.length) out.push({ of: falls });
    return out.filter((g) => g.of.length > 1).map((g, i) => {
      const box = new THREE.Box3(), all = (k) => g.of.flatMap((e) => e[k]);
      for (const e of g.of) if (e.parts.length) box.union(e.box);
      return { key: `nhóm${i}`, zone: g.of[0].zone, of: g.of, y: g.y, hill: !!g.hill, kids: [], nodes: all('nodes'), cols: all('cols'), colIx: all('colIx'), parts: all('parts'), box };
    });
  }

  /** Cây hoang của một ô (wild.js) mọc lên, dọn đi. */
  join(list) { for (const e of list) { this.ents.set(e.key, e); this.wild.set(e.ref, e); } }
  leave(list) { for (const e of list) { this.ents.delete(e.key); this.wild.delete(e.ref); } }

  /** Vật có sẵn theo ref (phần sau dấu ~ là cây trên đồi đã bị bỏ); chấp nhận lệch vị trí nhỏ sau khi nướng lại. */
  find(ref) {
    if (ref.startsWith('wild|')) return this.wild.get(ref.split('~')[0]) ?? null;      // cây hoang: chỉ có khi ô của nó đang mọc
    if (!this.byRef) this.byRef = new Map([...this.pieces, ...this.ents.values()].map((e) => [e.ref, e]));
    [ref] = ref.split('~');
    const hit = this.byRef.get(ref);
    if (hit) return hit;
    const [zone, x, y, z, n] = ref.split('|');
    let best = null, bd = 0.6;
    for (const e of [...this.ents.values(), ...this.pieces]) {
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
    for (const p of [e, ...(e.kids ?? [])].flatMap((q) => q.parts)) {
      // một mảnh có thể bị ẩn cả khi xoá riêng lẫn khi xoá cả nhóm
      p.hid = (p.hid ?? 0) + (off ? 1 : -1);
      if (p.hid !== (off ? 1 : 0)) continue;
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
    const cols = [e, ...(e.kids ?? [])].flatMap((q) => q.colIx);
    for (const i of cols) this.colliders[i].off = off;
    physics.setRemoved(cols, off);
  }
  /** Vật đang không hiện: đã xoá, hoặc đi theo quả đồi đã dời. */
  gone(e) { return !!e.off || e.parts[0].hid > 0; }
  /** Mã để đặt bản sao của vật có sẵn; cây trên đồi đã xoá thì ghi vào sau dấu ~. */
  idOf(e) { if (e.wild) return `spr:${e.sprite.tex}`; const no = (e.kids ?? []).flatMap((k, i) => (k.off ? [i] : [])); return no.length ? `${e.ref}~${no.join(',')}` : e.ref; }

  /** Mẫu để đặt: {make() -> Object3D, cols: [{n, M}], lights, box, sprite}. id: "spr:ảnh", "rào:ref+ref…" hoặc ref của vật có sẵn. */
  get(id) {
    if (this.cache.has(id)) return this.cache.get(id);
    if (isFall(id)) return buildFall(id);
    if (id.startsWith(TOWN)) { const m = buildTown(id) ?? buildProp(id); this.cache.set(id, m); return m; }
    if (id === FOG || id.startsWith(PERSON) || isIsle(id)) { const m = id === FOG ? buildFog() : isIsle(id) ? isleOf(id) : buildPerson(id); this.cache.set(id, m); return m; }
    if (id.startsWith('núi:')) { const m = this.withFall(id.slice(4)); this.cache.set(id, m); return m; }
    let nodes, cols, at, sprite = false, span = 0, hill = false, kids = [];
    if (id.startsWith('spr:')) {
      const s = this.sprites.get(id.slice(4));
      if (!s) { this.cache.set(id, null); return null; }
      const owner = s.list.map((n) => this.ents.get(entKey(n))).find((e) => e?.sprite && e.colIx.length);
      const n = owner?.sprite ?? s.node;
      nodes = [n]; cols = owner?.cols ?? (TREE.test(id) ? [{ cyl: [TRUNK, 3], xf: [1, 0, 0, 0, 1, 0, 0, 0, 1, n.xf[9], n.xf[10] + 1.5, n.xf[11]] }] : []); at = new THREE.Vector3(...n.xf.slice(9)); sprite = true;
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
      if (!e && legacyPlants.has(id)) return this.get('spr:env/bush.png');
      if (!e) { this.cache.set(id, null); return null; }
      ({ nodes, cols, at } = e); sprite = !!e.sprite; hill = !!e.hill;
      const no = (id.split('~')[1] ?? '').split(',');
      kids = (e.kids ?? []).filter((_, i) => !no.includes(String(i)));
      nodes = [...nodes, ...kids.flatMap((k) => k.nodes)]; cols = [...cols, ...kids.flatMap((k) => k.cols)];
    }
    const inv = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z), local = (n) => xfMatrix(n.xf).premultiply(inv);
    const face = new Set(kids.flatMap((k) => k.nodes));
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
        if (face.has(n)) m.userData.face = true;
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
        if (M) { m.matrixAutoUpdate = false; m.matrix.copy(M); if (src.userData.face) m.userData.face = M; }
        grp.add(m);
      }
      return grp;
    };
    const p = { make, sprite, span, hill, kids: kids.map((k) => ({ ref: k.ref, at: k.at.clone().sub(at) })), lights, box, cols: cols.map((n) => ({ n, M: local(n) })), inst: sprite && meshes.every((q) => !q.src.userData.billboard) ? meshes : null };
    this.cache.set(id, p);
    return p;
  }
  /** Quả đồi có sẵn kèm một dòng thác đổ ở mặt trước. */
  withFall(ref) {
    const hill = this.get(ref);
    if (!hill) return null;
    const o = hill.make(), rc = new THREE.Raycaster(), solid = o.children.filter((m) => !m.userData.face), { min, max } = hill.box;
    o.updateMatrixWorld(true);
    const H = (x, z) => { rc.set(new THREE.Vector3(x, max.y + 1, z), new THREE.Vector3(0, -1, 0)); return Math.max(0, rc.intersectObjects(solid, false)[0]?.point.y ?? 0); };
    let z = max.z;
    while (z > min.z && H(0, z) < 0.5) z -= 0.25;
    // mỗi tầng một bậc thác, từ chân lên đỉnh
    const falls = [];
    for (let y = 0; z > min.z && falls.length < 4; z -= 0.25) {
      if (H(0, z) < y + 0.7) continue;
      const f = fitFall(H, 0, z);
      if (!f || (falls.length && f.g < y - 0.3)) break;
      falls.push({ ...f, make: buildFall(f.p).make });
      y = H(f.x, f.z); z = Math.min(z, f.z);
    }
    return { ...hill, make: () => { const g = hill.make(); for (const f of falls) { const w = f.make(); w.position.set(f.x, f.g, f.z); w.rotation.y = THREE.MathUtils.degToRad(f.r); g.add(w); } return g; } };
  }
}
