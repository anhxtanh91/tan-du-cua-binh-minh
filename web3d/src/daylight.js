// Ánh sáng theo giờ trong ngày (chuyển từ _tod_preset / _apply_outdoor_light của peacehaven_3d.gd),
// cộng phần chỉnh riêng cho rừng (forest = 1): nắng gắt hơn chút, bóng mát xanh hơn, đêm sương xanh thẫm.
import * as THREE from 'three';
import { srgb } from './materials.js';

const C = (r, g, b) => [r, g, b];
const PRESETS = [
  { sun_rot: [-34, -36], sun_col: C(1.0, 0.88, 0.68), sun_e: 1.05, amb_col: C(0.42, 0.40, 0.44), amb_e: 0.42, fog_col: C(0.78, 0.74, 0.64), fog_d: 0.008,
    sky_top: C(0.24, 0.46, 0.76), sky_hor: C(0.86, 0.78, 0.64), warmth: 0.05, grade: C(1.03, 1.0, 0.94), lamp: 0.35, win: 0.18 },
  { sun_rot: [-44, 32], sun_col: C(1.0, 0.96, 0.86), sun_e: 1.08, amb_col: C(0.46, 0.50, 0.54), amb_e: 0.46, fog_col: C(0.78, 0.84, 0.86), fog_d: 0.007,
    sky_top: C(0.22, 0.52, 0.84), sky_hor: C(0.84, 0.88, 0.92), warmth: 0.02, grade: C(1.01, 1.01, 0.99), lamp: 0.35, win: 0.18 },
  { sun_rot: [-18, -56], sun_col: C(1.0, 0.56, 0.30), sun_e: 0.92, amb_col: C(0.36, 0.26, 0.34), amb_e: 0.38, fog_col: C(0.76, 0.48, 0.38), fog_d: 0.011,
    sky_top: C(0.20, 0.16, 0.38), sky_hor: C(0.88, 0.48, 0.32), warmth: 0.08, grade: C(1.05, 0.97, 0.92), lamp: 1.6, win: 0.58 },
  { sun_rot: [-42, 24], sun_col: C(0.42, 0.54, 0.88), sun_e: 0.30, amb_col: C(0.14, 0.16, 0.28), amb_e: 0.34, fog_col: C(0.08, 0.10, 0.18), fog_d: 0.014,
    sky_top: C(0.04, 0.06, 0.14), sky_hor: C(0.10, 0.13, 0.24), warmth: -0.04, grade: C(0.90, 0.92, 1.10), lamp: 2.4, win: 0.25 },
  { sun_rot: [-62, 6], sun_col: C(1.0, 0.97, 0.90), sun_e: 1.12, amb_col: C(0.47, 0.50, 0.53), amb_e: 0.47, fog_col: C(0.80, 0.84, 0.86), fog_d: 0.006,
    sky_top: C(0.20, 0.50, 0.86), sky_hor: C(0.82, 0.87, 0.92), warmth: 0.02, grade: C(1.01, 1.01, 0.99), lamp: 0.2, win: 0.12 },
];
// đêm -> bình minh -> trưa -> chiều -> hoàng hôn -> đêm
const KEYS = [[0, 3], [300, 3], [390, 1], [720, 4], [930, 0], [1095, 2], [1290, 3], [1440, 3]];

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function lightAt(minutes, forest = 1) {
  const m = ((minutes % 1440) + 1440) % 1440;
  let a = KEYS[0], b = KEYS[1];
  for (let i = 0; i < KEYS.length - 1; i++) if (m >= KEYS[i][0] && m <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  let t = Math.min(1, Math.max(0, (m - a[0]) / Math.max(1, b[0] - a[0])));
  t = t * t * (3 - 2 * t);
  const pa = PRESETS[a[1]], pb = PRESETS[b[1]];
  const d = {};
  for (const k in pa) d[k] = mix(pa[k], pb[k], t);
  const day = smooth(0.31, 1.02, d.sun_e);
  d.sun_e *= 1 + forest * 0.045;
  d.amb_e *= 1 - forest * day * 0.19;
  d.amb_col = mix(d.amb_col, [0.29, 0.39, 0.54], forest * day * 0.46);
  d.fog_col = mix(d.fog_col, [0.12, 0.22, 0.36], forest * (1 - day) * 0.38);
  d.fog_d += forest * 0.001;
  d.day = day;
  d.night = m >= 1320 || m < 300;
  return d;
}

/** Áp ánh sáng lên cảnh. Cường độ nhân π vì three.js dùng đơn vị vật lý (Lambert chia π). */
export function applyLight(d, { sun, amb, hemi, fog, sky, post, glow, fogK = 1.3 }) {
  const e = new THREE.Euler(THREE.MathUtils.degToRad(d.sun_rot[0]), THREE.MathUtils.degToRad(d.sun_rot[1]), 0, 'YXZ');
  sun.userData.dir = new THREE.Vector3(0, 0, -1).applyEuler(e);
  sun.color.copy(srgb(...d.sun_col));
  sun.intensity = d.sun_e * Math.PI * 0.95;
  amb.color.copy(srgb(...d.amb_col));
  amb.intensity = d.amb_e * Math.PI * 1.05;
  hemi.intensity = 0.25 * d.day * Math.PI;
  fog.color.copy(srgb(...d.fog_col));
  fog.density = d.fog_d * fogK;
  sky.uniforms.top.value.copy(srgb(...d.sky_top));
  sky.uniforms.hor.value.copy(srgb(...d.sky_hor));
  const u = post.uniforms;
  u.daylight.value = d.day;
  u.warmth.value = d.warmth;
  u.grade_tint.value.set(...d.grade);
  u.bloom_strength.value = d.night ? 0.16 : 0.22;
  u.mote_intensity.value = d.night ? 0.35 : 0.7;
  glow.intensity = (1 - d.day) * 1.0 * Math.PI;
}
