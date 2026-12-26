// Dựng lại trạng thái logic Chương 1 từ ảnh chụp trong world.json (tests/bake_world.gd, mục "snap"):
// nút sống (NPC, quái, đồ nhặt, đèn nến...), đối tượng nhiệm vụ và các mảng/dict dùng chung giữa chúng.
import {
  AStar3D, BakedMesh, BoxShape3D, CollisionShape3D, Color, Dict, GdObject, ImageTexture, Label3D, MeshInstance3D, Node3D, OmniLight3D,
  Rect2, Sprite3D, StandardMaterial3D, StaticBody3D, Vector2, Vector3, load,
} from './gd.js';
import { SideEnemy } from './sideEnemy.js';
import { CHIEFS, GORE, SideQuests } from './sideQuests.js';
import { MainQuest } from './mainQuest.js';
import { LiveWorld } from './liveWorld.js';
import { Apiary } from './apiary.js';
import { Haldor } from './haldor.js';
import { VillageLevels } from './villageLevels.js';

const CLASSES = { side_enemy: SideEnemy, ch1_side_quests: SideQuests, ch1_main_quest: MainQuest, ch1_world: LiveWorld, apiary: Apiary, haldor: Haldor };
const NODES = { Sprite3D, Label3D, MeshInstance3D, OmniLight3D, StaticBody3D, CollisionShape3D };
const V3 = (a) => new Vector3(a[0], a[1], a[2]);

/** Vật liệu shader (nước, lửa) mà logic chỉ cầm chứ không vẽ lại. */
class ShaderMat extends GdObject { constructor(three) { super(); this.three = three; } _sync() { return this.three; } set_shader_parameter(k, v) { const u = (this.three?.uniforms ?? this.three?.userData.lantern)?.[k]; if (u) u.value = v; } }

export function hydrate(host, data, world) {
  const { objects, refs, live } = data.snap;
  const mats = [];
  const mat = (i) => {
    if (i === undefined || i === null || i < 0) return null;
    if (!mats[i]) { const d = data.materials[i]; mats[i] = d.cls === 'StandardMaterial3D' ? StandardMaterial3D.baked(world.mat(i), d) : new ShaderMat(world.mat(i)); if (d.tex) mats[i].albedo_texture = texture(d.tex); }
    return mats[i];
  };
  const atlas = new Map();
  function texture(t) {
    if (!t) return null;
    if (typeof t === 'string') return load('res://assets/' + t);
    if (!t.atlas) return null;
    const k = t.atlas + t.region;
    if (!atlas.has(k)) { const [x, y, w, h] = t.region, src = load('res://assets/' + t.atlas), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src.t.image, x, y, w, h, 0, 0, w, h); atlas.set(k, ImageTexture.from_canvas(c)); }
    return atlas.get(k);
  }

  // ------------------------------------------------------------ nút sống
  const nodes = live.map((d) => {
    const cls = d.obj !== undefined ? CLASSES[objects[d.obj].script] : NODES[d.cls];
    const n = new (cls || Node3D)();
    n.name = d.name;
    n.position = V3(d.pos); n.rotation = V3(d.rot); n.scale = V3(d.scale); n.visible = d.vis;
    if (d.s) {
      const s = d.s;
      Object.assign(n, { texture: texture(s.tex), hframes: s.hf, vframes: s.vf, frame: s.fr, pixel_size: s.px, offset: new Vector2(...s.off), flip_h: s.flip, billboard: s.bb,
        shaded: s.shaded, alpha_cut: s.alpha, centered: s.centered, no_depth_test: s.nodepth, render_priority: s.prio, cast_shadow: s.shadow, double_sided: s.ds, region: s.rgn });
      n.modulate = new Color(...s.mod);
      if (s.mo >= 0) { const m = data.materials[s.mo]; if (m.cls === 'ShaderMaterial') { n._isSpecial = true; n._special = () => world.buildSprite(s); } }
    } else if (d.l) {
      const l = d.l;
      Object.assign(n, { text: l.text, pixel_size: l.px, font_size: l.fs, outline_size: l.os, no_depth_test: l.nodepth, render_priority: l.prio, width: l.w, billboard: l.bb });
      n.modulate = new Color(...l.mod); n.outline_modulate = new Color(...l.omod);
    } else if (d.m) {
      n.mesh = new BakedMesh(world, { ...d.m, name: d.name, path: d.name, so: [] });
      if (d.m.size) n.mesh.size = d.m.size.length === 2 ? new Vector2(...d.m.size) : V3(d.m.size);
      n.material_override = mat(d.m.mo);
      n.cast_shadow = d.m.shadow;
    } else if (d.o) {
      n.light_color = new Color(...d.o.col); n.light_energy = d.o.e; n.omni_range = d.o.r; n.omni_attenuation = d.o.att;
    } else if (d.cls === 'CollisionShape3D') n.disabled = d.off;
    for (const g of d.groups || []) n.add_to_group(g);
    return n;
  });
  const roots = {};
  live.forEach((d, i) => { if (d.up === undefined && !d.upname && d.name.startsWith('Zone_')) roots[d.name] = nodes[i]; });
  live.forEach((d, i) => {
    if (d.up !== undefined) nodes[d.up].add_child(nodes[i]);
    else {
      const z = d.upname && roots[d.upname.split('/')[0]]; // cha là nút tĩnh trong vùng: gắn thẳng vào gốc vùng
      if (z) nodes[i].position = V3([d.pos[0] - z.position.x, d.pos[1] - z.position.y, d.pos[2] - z.position.z]);
      (z || host).add_child(nodes[i]);
    }
  });

  // ------------------------------------------------------------ đối tượng và dữ liệu dùng chung
  const objs = objects.map((o, i) => (i === 0 ? host : o.live !== undefined ? nodes[o.live] : new CLASSES[o.script]()));
  const shared = refs.map((r) => (Array.isArray(r) ? [] : new Dict()));
  const val = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(val);
    if ('$a' in v) return shared[v.$a];
    if ('$d' in v) return shared[v.$d];
    if ('$o' in v) return objs[v.$o];
    if ('$n' in v) return nodes[v.$n];
    if ('$v2' in v) return new Vector2(...v.$v2);
    if ('$v3' in v) return V3(v.$v3);
    if ('$c' in v) return new Color(...v.$c);
    if ('$r' in v) return new Rect2(...v.$r);
    if ('$inf' in v) return v.$inf * Infinity;
    if ('$t' in v) return texture(v.$t);
    if ('$m' in v) return mat(v.$m);
    if ('$mesh' in v) return new BakedMesh(world, { mesh: v.$mesh, mo: -1, shadow: 1, name: '', path: '' });
    if ('$script' in v) return CLASSES[v.$script] ?? null;
    if ('$cb' in v) { const o = val(v.$cb[0]); return (...a) => o[v.$cb[1]](...a); }
    throw new Error('kiểu lạ trong ảnh chụp: ' + JSON.stringify(v));
  };
  refs.forEach((r, i) => {
    if (Array.isArray(r)) shared[i].push(...r.map(val));
    else for (const [k, v] of r.d) shared[i][val(k)] = val(v);
  });
  objects.forEach((o, i) => { for (const k of Object.keys(o.vars)) {
    const v = val(o.vars[k]), cur = objs[i][k];
    // null trong ảnh chụp mà lớp JS đã tự tạo sẵn (bảng câu cá...) thì giữ bản của JS
    if (typeof cur !== 'function' && !(v === null && cur instanceof GdObject)) objs[i][k] = v;
  } });
  live.forEach((d, i) => { for (const k of Object.keys(d.meta || {})) nodes[i].set_meta(k, val(d.meta[k])); });
  objects.forEach((o, i) => { for (const [sig, to, fn] of o.signals || []) if (to) { const t = val(to); objs[i][sig].connect((...a) => t[fn](...a)); } });

  // những thứ ảnh chụp không giữ được: tham chiếu yếu và hàm vô danh
  const side = host._side;
  for (const o of [side.apiary, side.river]) o.q = { get_ref: () => side };
  for (const rec of side.world._wolves) rec.node.died.connect(() => { rec.dead_t = 0; });
  for (const e of side._enemies) { e.node.boss = CHIEFS.has(e.kind); e.node.gore = GORE[e.kind] ?? 'máu'; }

  VillageLevels.set_data(data.levels.outlines, data.levels.stairs);
  const g = host._village_graph = new AStar3D();
  for (const [id, p] of data.graph.pts) g.add_point(id, V3(p));
  for (const [a, b] of data.graph.links) g.connect_points(a, b);

  // khối va chạm bật/tắt được (cổng gỗ, dốc leo, song sắt)
  const colliders = [];
  for (const n of data.nodes) {
    if (n.t !== 'col' || n.live === undefined) continue;
    const c = nodes[n.live];
    if (n.box) { c.shape = new BoxShape3D(); c.shape.size = V3(n.box); }
    colliders.push({ node: c, desc: n });
  }
  return { nodes, colliders, texture };
}
