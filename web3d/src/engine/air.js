// Lửa, tia lửa, khói, bụi nước gắn liền với vật (lửa trại, đuốc, ống khói, chân thác): card đồ hoạ tự tính hết nên đặt bao nhiêu cũng không tốn CPU,
// và vật đặt ở đâu (bản đồ, sự kiện dọc đường, F2) cũng tự cháy. Kit.build() (map/town.js) và buildFall() (map/falls.js) gọi airMeshes().
import * as THREE from 'three';
import { shared } from '../materials.js';
import { BEND, BEND_PARS } from './bend.js';

/** Gió (m/s), giờ nấu ăn (0..1), màu khói, độ tối của trời; map/ambience.js đổi mỗi khung hình. */
export const AIR = { uGust: { value: 0.6 }, uMeal: { value: 0.6 }, uTone: { value: new THREE.Color(0.5, 0.5, 0.5) }, uDark: { value: 0 } };

export const NOISE = /* glsl */`
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const fogged = (U) => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...BEND, ...AIR, uTime: shared.uTime, uChart: shared.uChart, ...U });
const HEAD = BEND_PARS + NOISE + /* glsl */`
#include <fog_pars_vertex>
uniform float uTime, uChart, uGust, uMeal, uDark;
/** Đặt góc tấm hình quay mặt về máy quay: at là chỗ đứng trong thế giới, base là chân vật (cả cột khói theo độ cao đất ở chân). */
void put(vec3 at, vec2 base, vec2 corner) {
  at.y += bend(base);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec4 mvPosition = viewMatrix * vec4(at + right * corner.x + up * corner.y, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

let flame, puff;
/** Ngọn lửa 22 x 24 điểm ảnh, 11 hình mỗi giây, ba lưỡi lửa cao thấp đuổi nhau. */
const flameMat = () => flame ??= new THREE.ShaderMaterial({
  fog: true, uniforms: fogged({}), side: THREE.DoubleSide,
  vertexShader: HEAD + /* glsl */`
    attribute vec4 iAt; varying vec2 vUv; varying float vSeed;
    void main() {
      vec4 o = modelMatrix * vec4(iAt.xyz, 1.0); float k = length(modelMatrix[1].xyz) * iAt.w;
      vUv = uv; vSeed = fract(o.x * 0.317 + o.z * 0.713) * 40.0;
      put(o.xyz, o.xz, position.xy * k);
      if (uChart > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: NOISE + /* glsl */`
    #include <fog_pars_fragment>
    uniform float uTime, uGust; varying vec2 vUv; varying float vSeed;
    void main() {
      vec2 p = (floor(vUv * vec2(22.0, 24.0)) + 0.5) / vec2(22.0, 24.0);
      float t = floor(uTime * 11.0) / 11.0 + vSeed, y = p.y, h = -1.0;
      float x = (p.x - 0.5) * 2.0 - y * y * min(0.5, uGust * 0.09) - sin(t * 3.1 + y * 4.0) * 0.1 * y;
      for (int i = 0; i < 3; i++) {
        float f = float(i), c = (f - 1.0) * 0.36, tall = (i == 1 ? 0.88 : 0.52) + 0.13 * sin(t * (4.3 + f * 1.7) + f * 2.4), v = y / tall;
        if (v > 1.0) continue;
        float lean = (vn(vec2(f * 9.0, y * 3.0 - t * 2.6)) - 0.5) * 0.7 * y;
        h = max(h, (i == 1 ? 0.5 : 0.36) * pow(1.0 - v, 1.05) * smoothstep(-0.2, 0.16, v) - abs(x - c * (1.0 - 0.5 * v) - lean));
      }
      h += (vn(vec2(p.x * 7.0, y * 6.0 - t * 4.6) + vSeed) - 0.5) * 0.34 * (0.2 + y);
      if (h < 0.0) discard;
      float core = h * 1.5 - y * 0.32;
      vec3 c = core > 0.46 ? vec3(1.0, 0.66, 0.2) : core > 0.24 ? vec3(0.95, 0.38, 0.03) : core > 0.05 ? vec3(0.78, 0.13, 0.008) : vec3(0.36, 0.03, 0.006);
      gl_FragColor = vec4(c, 1.0);
      #include <fog_fragment>
    }`,
});
/** Hạt: khói lửa trại 0, khói bếp 1, tia lửa 2, bụi nước chân thác 3. Màu nhân sẵn độ đục nên tia lửa cộng sáng còn khói thì che. */
const puffMat = () => puff ??= new THREE.ShaderMaterial({
  fog: true, uniforms: fogged({}), transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: HEAD + /* glsl */`
    attribute vec4 iAt; attribute vec2 iPh; varying vec2 vUv; varying vec4 vHow;
    void main() {
      vec4 o = modelMatrix * vec4(iAt.xyz, 1.0); float k = length(modelMatrix[1].xyz) * iAt.w, kind = iPh.y, own = fract(o.x * 0.317 + o.z * 0.713), a = 0.0, size = 0.0;
      float rate = kind < 0.5 ? 0.19 : kind < 1.5 ? 0.11 : kind < 2.5 ? 0.55 + 0.4 * fract(iPh.x * 7.3) : 0.7, run = uTime * rate + iPh.x + own, t = fract(run), r = h21(vec2(floor(run), iPh.x * 91.0)), q = h21(vec2(iPh.x * 57.0, floor(run) + 3.0));
      vec3 p = o.xyz; float wind = min(2.6, uGust);
      if (kind < 1.5) {
        float tall = kind < 0.5 ? 3.6 : 4.4;
        p += vec3(wind * t * t * 1.5 + sin(run * 5.0 + r * 6.0) * 0.16 * t + (r - 0.5) * 0.2, t * tall * (1.0 - 0.1 * wind), (q - 0.5) * 0.3) * k;
        size = (0.42 + 1.5 * t) * k; a = smoothstep(0.0, 0.14, t) * pow(1.0 - t, 1.2) * (kind < 0.5 ? 0.4 : 0.5 * uMeal * step(own, 0.85));
      } else if (kind < 2.5) {
        float g = r * 6.28 + t * 4.0;
        p += vec3(cos(g) * (0.1 + 0.22 * t) + wind * t * t * 0.5, 0.25 + t * (0.9 + 1.3 * q), sin(g) * 0.12) * k;
        size = 0.05 * (1.3 - t) * sqrt(k); a = (1.0 - t) * step(0.25, fract(t * 6.0 + r) + 0.4);
      } else {
        float g = (r - 0.5) * 3.0;
        p += vec3((iPh.x - 0.5) * 1.5 + g * 0.35 * t, 0.1 + t * (1.0 + q) - t * t * 1.1, 0.1 + 0.5 * t * q) * k;
        size = (0.3 + 0.75 * t) * k; a = smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.34;
      }
      vUv = uv; vHow = vec4(kind, t, a, r * 30.0);
      put(p, o.xz, position.xy * size);
      if (a < 0.004 || uChart > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: NOISE + /* glsl */`
    #include <fog_pars_fragment>
    uniform vec3 uTone; uniform float uDark, uTime; varying vec2 vUv; varying vec4 vHow;
    void main() {
      float a = vHow.z, t = vHow.y; vec3 c;
      if (vHow.x > 1.5 && vHow.x < 2.5) { gl_FragColor = vec4((t < 0.3 ? vec3(1.0, 0.8, 0.36) : t < 0.7 ? vec3(1.0, 0.4, 0.06) : vec3(0.7, 0.12, 0.02)) * a, 0.0); return; }
      vec2 q = (floor(vUv * 18.0) + 0.5) / 18.0 - 0.5;
      float d = 1.0 - length(q) * 2.0 + (vn(q * 6.0 + vHow.w + vec2(0.0, -uTime * 0.25)) - 0.5) * 0.9;
      a *= floor(clamp(d * 1.5, 0.0, 1.0) * 5.0 + 0.5) / 5.0;
      if (a < 0.01) discard;
      c = vHow.x > 2.5 ? mix(uTone, vec3(1.0), 0.35 * (1.0 - uDark)) : uTone * mix(0.82, 1.06, smoothstep(-0.3, 0.4, q.y + d * 0.3));
      if (vHow.x < 0.5) c = mix(vec3(0.6, 0.22, 0.05), c, smoothstep(0.0, 0.34, t));      // khói sát ngọn lửa hắt màu cam
      gl_FragColor = vec4(c, a);
      #include <fog_fragment>
      gl_FragColor.rgb *= a;
    }`,
});

const quad = new THREE.PlaneGeometry(1, 1), up = new THREE.PlaneGeometry(0.95, 1).translate(0, 0.46, 0);
function cloud(base, at, ph, reach) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(base.index); g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); if (ph) g.setAttribute('iPh', new THREE.InstancedBufferAttribute(new Float32Array(ph), 2));
  g.instanceCount = at.length / 4;
  const box = new THREE.Box3(); for (let i = 0; i < at.length; i += 4) box.expandByPoint(new THREE.Vector3(at[i], at[i + 1], at[i + 2]));
  g.boundingBox = box.expandByScalar(reach); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return g;
}
const PARTS = { lửa: [[0, 6], [2, 9]], đuốc: [[2, 4]], bếp: [[1, 8]], thác: [[3, 14]] };
/**
 * list: [{kind: 'lửa' lửa trại (lửa, khói, tia lửa) | 'đuốc' (lửa, tia lửa) | 'bếp' (khói ống khói) | 'thác' (bụi nước), p: Vector3 trong toạ độ của vật, s: cỡ}].
 * Trả về hàm thêm các tấm hình vào một Group, hoặc null nếu không có gì.
 */
export function airMeshes(list) {
  if (!list.length) return null;
  const fire = [], at = [], ph = [];
  for (const { kind, p, s } of list) {
    if (kind === 'lửa' || kind === 'đuốc') fire.push(p.x, p.y, p.z, s);
    for (const [k, n] of PARTS[kind]) for (let i = 0; i < n; i++) { at.push(p.x, p.y + (k === 0 ? 0.7 * s : 0), p.z, s); ph.push((i + 0.5) / n, k); }
  }
  const a = fire.length ? cloud(up, fire, null, 1.4) : null, b = cloud(quad, at, ph, 6);
  return (group) => {
    for (const [g, m, order] of [[a, flameMat, 3], [b, puffMat, 6]]) if (g) { const q = new THREE.Mesh(g, m()); q.renderOrder = order; q.userData.air = true; q.raycast = () => {}; group.add(q); }
  };
}
