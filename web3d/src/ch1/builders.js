// 3D HD-2D Zone Builders for Chapter 1 (MQ_01_ROTTING_PRAYER)
// - Map_Church_Backroom: 1:1 human-scaled Church Backroom diorama + soft sunbeam (connected to Church Main Hall!)
// - Map_Church_Interior: Full rich Church Main Hall (Gian chính Nhà Thờ) with pews, stained glass, altar & night blood trail
// - Map_Village_Peacehaven: Circular Peacehaven map with 100% STRAIGHT compact Octopath II houses, spacious gardens,
//   red-canopy stalls, glowing timber palisade & barrier dome, ZERO stuck colliders
// - Map_Church_Crypt: Subterranean basalt crypt with Barrier Crystal, sacrifice altar & blood-stained diary
// - Map_Dawnlight_Woods: Misty forest west of Peacehaven with 3 Sun Herbs & fallen watchtower patrol soldier
import {
  $consts, BoxMesh, BoxShape3D, CollisionShape3D, GdObject, GeometryInstance3D, Mesh, MeshInstance3D, 
  RandomNumberGenerator, StaticBody3D, SurfaceTool, TAU, Vector2, Vector3,
} from './gd.js';
import { flip3, flipX } from '../map/flip.js';

const CHURCH_FRONT = flip3(-14.6, 0, -15.4);
const GRAVEYARD = flip3(22, 0, 43);
const VILLAGE_BENCHES = [new Vector2(flipX(-3.4), -2.1), new Vector2(flipX(14), 27), new Vector2(flipX(39), 3), new Vector2(flipX(24), -9), new Vector2(flipX(17.35), -8.05), new Vector2(flipX(-21.28), 9.93), new Vector2(flipX(12.4), -24.9), new Vector2(flipX(31.7), 8), new Vector2(flipX(-2.65), -16.45), new Vector2(flipX(41.85), -9.15)];

export class Builders extends GdObject {

  static add_box(parent, pos, size, mat, with_collider = true, shadow = true) {
    let mi = new MeshInstance3D();
    let bm = new BoxMesh();
    bm.size = size.copy();
    mi.mesh = bm;
    mi.material_override = mat;
    mi.position = pos.copy();
    mi.cast_shadow = shadow ? GeometryInstance3D.SHADOW_CASTING_SETTING_ON : GeometryInstance3D.SHADOW_CASTING_SETTING_OFF;
    parent.add_child(mi);
    if (with_collider) {
      let sb = new StaticBody3D();
      let cs = new CollisionShape3D();
      let bs = new BoxShape3D();
      bs.size = size.copy();
      cs.shape = bs;
      sb.add_child(cs);
      mi.add_child(sb);
    }
    return mi;
  }

  // Mặt khối tinh thể có cạnh sắc: lăng trụ n mặt + chóp nhọn trên/dưới, pháp tuyến phẳng từng mặt.
  static make_crystal_mesh(r, body_h, top_h, bot_h, sides = 6, seed_v = 1, twist = 0) {
    let rnd = new RandomNumberGenerator();
    rnd.seed = seed_v;
    let lo = [];
    let hi = [];
    for (let i = 0, n1 = sides; i < n1; i++) {
      let a = TAU * i / sides + rnd.randf_range(-0.12, 0.12);
      let k1 = r * rnd.randf_range(0.82, 1);
      let k2 = r * rnd.randf_range(0.70, 0.92);
      lo.push(new Vector3(Math.cos(a) * k1, -body_h * 0.5, Math.sin(a) * k1));
      hi.push(new Vector3(Math.cos(a + twist) * k2, body_h * 0.5 + rnd.randf_range(-0.06, 0.06) * body_h, Math.sin(a + twist) * k2));
    }
    let top = new Vector3(rnd.randf_range(-0.08, 0.08) * r, body_h * 0.5 + top_h, rnd.randf_range(-0.08, 0.08) * r);
    let bot = new Vector3(0, -body_h * 0.5 - bot_h, 0);
    let st = new SurfaceTool();
    st.begin(Mesh.PRIMITIVE_TRIANGLES);
    st.set_smooth_group(-1);
    for (let i = 0, n2 = sides; i < n2; i++) {
      let j = (i + 1) % sides;
      Builders._tri(st, lo[i], hi[i], hi[j]);
      Builders._tri(st, lo[i], hi[j], lo[j]);
      Builders._tri(st, hi[i], top, hi[j]);
      Builders._tri(st, lo[j], bot, lo[i]);
    }
    st.generate_normals();
    return st.commit();
  }

  static _tri(st, a, b, c) {
    st.add_vertex(a);
    st.add_vertex(b);
    st.add_vertex(c);
  }
}
$consts(Builders, { CHURCH_FRONT, GRAVEYARD, VILLAGE_BENCHES, });
