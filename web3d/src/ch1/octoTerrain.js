// Hậu kỳ và không khí rừng (phần dùng lúc chơi của scripts/hd2d/octo_terrain.gd).
import { Environment, Color, Vector3 } from './gd.js';
export class OctoTerrain {
  static set_post(dof, on, night) {
    const p = on ? { dof_strength: 1.35, focus_band: 0.15, focus_y: 0.56, bloom_strength: night ? 0.16 : 0.22, bloom_threshold: 0.8, vignette_strength: 0.36, warmth: night ? -0.04 : 0.04,
      mote_intensity: night ? 0.35 : 0.7, grade_tint: night ? new Vector3(0.92, 0.96, 1.08) : new Vector3(1.02, 1, 0.92) }
      : { dof_strength: 0.92, focus_band: 0.16, focus_y: 0.54, bloom_threshold: 0.84, vignette_strength: 0.28 };
    for (const k in p) dof.set_shader_parameter(k, p[k]);
  }

  static set_atmosphere(env, sky, sun, zone, night) {
    env.background_mode = Environment.BG_SKY;
    env.fog_enabled = true;
    const C = (r, g, b) => new Color(r, g, b);
    const s = sky.sky_top_color ? sky : env.sky.sky_material;
    if (night) {
      env.fog_light_color = C(0.10, 0.12, 0.20); env.fog_density = 0.020; s.sky_top_color = C(0.02, 0.03, 0.08); s.sky_horizon_color = C(0.08, 0.10, 0.18);
      env.ambient_light_color = C(0.24, 0.27, 0.40); env.ambient_light_energy = 0.50; sun.light_color = C(0.58, 0.66, 0.98); sun.light_energy = 0.34;
    } else {
      env.fog_light_color = C(0.56, 0.62, 0.60); env.fog_density = 0.009; s.sky_top_color = C(0.40, 0.50, 0.56); s.sky_horizon_color = C(0.72, 0.74, 0.70);
      env.ambient_light_color = C(0.38, 0.44, 0.40); env.ambient_light_energy = 0.40; sun.light_color = C(1, 0.90, 0.70); sun.light_energy = 1;
    }
    sun.rotation_degrees = new Vector3(-48, -28, 0);
    for (const n of zone.get_tree().get_nodes_in_group('octo_day_fx')) if (zone.is_ancestor_of(n)) n.visible = !night;
  }
}
