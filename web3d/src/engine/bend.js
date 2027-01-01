// Uốn mọi vật theo cao thấp của mặt đất ngay trong card đồ hoạ: mã của game đặt vật trên mặt phẳng, đỉnh nào cũng được cộng thêm độ cao của đất tại (x, z) của nó (map/relief.js).
// Sửa thẳng các đoạn GLSL chung của three.js nên vật liệu nào cũng theo. ShaderMaterial tự viết gl_Position thì chèn BEND_PARS và cộng bend() lấy, uniform là BEND.
// Khung hình lấy độ cao ở chỗ máy quay nhìn làm mốc 0 (follow), nên máy quay, đèn, bóng đổ quanh Kael không phải đổi gì.
import * as THREE from 'three';
import { FINE, H2, RISER, RUNG, TALL, TIER, W2, X0, Z0, relief } from '../map/relief.js';

export const BEND = { uRelief: { value: relief.tex }, uReliefAt: { value: relief.at } };
export const BEND_PARS = /* glsl */`
uniform highp sampler2D uRelief; uniform vec2 uReliefAt;
float bend_h(vec2 p) {
  vec4 t = textureLod(uRelief, ((p - vec2(${X0}.0, ${Z0}.0)) / ${FINE}.0 + 0.5) / vec2(${W2}.0, ${H2}.0), 0.0);
  float m = floor(t.x + 0.5); if (abs(t.x - m) < 0.0001) t.x = m;      // như read() trong relief.js
  float n = floor(t.x), g = clamp(t.y, 0.01, 0.5);
  bool even = mod(n, 2.0) < 0.5;
  float s = smoothstep(0.5 - g, 0.5 + g, t.x - n), w = clamp(t.y * 2.0 - 1.0, 0.0, 1.0), k = max(1.0, floor(abs(${TALL.toFixed(2)} + (even ? t.w - t.z : t.z - t.w)) / ${TIER.toFixed(2)} + 0.5));
  if (w > 0.0) {      // khấc: xem rise() trong relief.js
    float x = clamp((t.x - n - 0.5) / ${RUNG.toFixed(2)} + k * 0.5, 0.0, k - 0.001), r = ${(RISER / RUNG).toFixed(4)} / (1.0 + 4.0 * max(0.0, t.y - 1.0));
    s = mix(s, (floor(x) + smoothstep(0.5 - r, 0.5 + r, fract(x))) / k, w);
  }
  return ${TALL.toFixed(2)} * (n + s) + (even ? mix(t.z, t.w, s) : mix(t.w, t.z, s));
}
float bend(vec2 p) { return uReliefAt.y == 1.0 ? bend_h(p) - uReliefAt.x : 0.0; }
vec2 bend_slope(vec2 p) { return uReliefAt.y > 0.0 ? vec2(bend_h(p + vec2(0.3, 0.0)) - bend_h(p - vec2(0.3, 0.0)), bend_h(p + vec2(0.0, 0.3)) - bend_h(p - vec2(0.0, 0.3))) / 0.6 : vec2(0.0); }
`;
/** Vách và sườn dốc của mặt đất: đá rễ cây ốp đứng, mép trên rủ cỏ sẫm. c: màu đất, w: toạ độ thế giới, j: nhiễu cho mép lởm chởm. Cần `varying vec3 vBend`. */
export const BEND_ROCK = /* glsl */`
// chạy ngang theo chân vách: hướng vách làm tròn về 8 phương để vân đá đứng thẳng mà không bị kéo giãn ở chỗ vách lượn
float bend_along(vec2 w) { float a = floor(atan(vBend.y, vBend.x) / 0.3926991 + 0.5) * 0.3926991; return dot(w, vec2(-sin(a), cos(a))); }
// vách quay lưng về phía máy quay chỉ thò ra mỗi mép trên: để nguyên cỏ, không thì thành vệt đá đứt đoạn
float bend_away(vec2 w) { return smoothstep(0.4, 0.75, dot(normalize(vBend.xy + 1e-5), normalize(cameraPosition.xz - w))); }
vec3 bend_rock(vec3 c, sampler2D rock, vec2 w, float j) {
  float s = length(vBend.xy) * (1.0 - bend_away(w)) + j;
  if (s < 0.7) return c;
  vec3 r = texture2D(rock, vec2(bend_along(w), vBend.z) * 0.42).rgb;
  return s < 0.86 ? c * mix(0.9, 0.6, smoothstep(0.7, 0.86, s)) : r * mix(0.62, 1.0, smoothstep(0.86, 1.3, s));
}
`;
/** Kael đứng dưới chân vách phía bắc thì đất phía trước che mất cậu: khoét lỗ thưa dần quanh cậu, như nhà cửa và cây. */
// (mảng số chứ không phải Vector: three chép riêng Vector cho từng vật liệu, còn mảng số thì mọi vật liệu dùng chung)
export const PEEP = { uPeep: { value: new Float32Array([0, 0, 1, 1]) }, uPeepAt: { value: new Float32Array([0, 1e6]) } };      // tâm và bán kính trên màn hình, có bật không; độ cao đất và z của Kael
/** Cây cỏ, đồ vẽ gộp và nhân vật được nâng nguyên khối theo gốc của nó, không thì đứng trên dốc sẽ bị xô nghiêng. Tấm nền vẽ gộp thì đặt BEND_SOFT, hình phẳng của nhân vật đặt BEND_RIGID. */
const RIGID = `
#if defined( USE_INSTANCING ) && ! defined( BEND_SOFT )
#define BEND_AT( p ) ( modelMatrix * instanceMatrix[ 3 ] ).xz
#define BEND_WHOLE
#elif defined( BEND_RIGID )
#define BEND_AT( p ) modelMatrix[ 3 ].xz
#define BEND_WHOLE
#else
#define BEND_AT( p ) ( p ).xz
#endif
`;
const LIT = '( defined( LAMBERT ) || defined( STANDARD ) || defined( PHONG ) )';
const C = THREE.ShaderChunk;
C.common += `\n#if ${LIT}\nvarying vec3 vBend;\nvarying float vBendZ; uniform vec4 uPeep; uniform vec2 uPeepAt;\n#endif\n`;      // dốc theo x, dốc theo z, độ cao của đất
C.logdepthbuf_pars_vertex += BEND_PARS + RIGID;
C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', /* glsl */`
vec2 bendAt = BEND_AT( modelMatrix * mvPosition );
#ifdef BEND_SEA
float bendY = uReliefAt.y == 1.0 ? - uReliefAt.x : 0.0;      // mặt biển phẳng lì, không trèo lên chân vách
#else
float bendY = bend( bendAt );
#endif
mvPosition = modelViewMatrix * mvPosition + viewMatrix * vec4( 0.0, bendY, 0.0, 0.0 );
#if ${LIT}
vBend = vec3( 0.0 ); vBendZ = bendAt.y;
if ( uReliefAt.y > 0.0 ) {
  #ifdef BEND_WHOLE
  vBend = vec3( 0.0, 0.0, bend_h( bendAt ) );
  #else
  vBend = vec3( bend_slope( bendAt ), bend_h( bendAt ) );
  #ifdef BEND_SEA
  vBend = vec3( 0.0 );
  #endif
  #endif
  #if ! defined( FLAT_SHADED ) && ! defined( BEND_WHOLE )
  if ( dot( vBend.xy, vBend.xy ) > 1e-6 ) {
    vec3 bendN = transformedNormal * mat3( viewMatrix );
    bendN.xz -= vBend.xy * bendN.y;
    transformedNormal = normalize( mat3( viewMatrix ) * bendN );
    vNormal = transformedNormal;
  }
  #endif
}
#endif`);
C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifdef BEND_SEA\nworldPosition.y += bendY;\n#else\nworldPosition.y += bend( BEND_AT( worldPosition ) );\n#endif');
THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = modelViewMatrix[ 3 ] + viewMatrix * vec4( 0.0, bend( modelMatrix[ 3 ].xz ), 0.0, 0.0 );');
C.clipping_planes_fragment += /* glsl */`
#if ${LIT}
if ( vBendZ > uPeepAt.y + 0.5 && vBend.z > uPeepAt.x + 0.7 ) {
  float peepK = 1.0 - smoothstep( 0.55, 1.0, length( gl_FragCoord.xy - uPeep.xy ) / uPeep.z );
  if ( peepK > 0.0 && fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ) < peepK * 0.9 ) discard;
}
#endif`;
for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms) Object.assign(s.uniforms, BEND, PEEP);

// phía mã JS: khung nhìn (bỏ vật khuất), điểm chiếu lên màn hình, đèn điểm cũng phải biết độ cao
const ball = new THREE.Sphere(), inFrame = THREE.Frustum.prototype.intersectsSphere;
THREE.Frustum.prototype.intersectsSphere = function (s) {
  if (relief.at[1] !== 1 || !(s.radius < 1e4)) return inFrame.call(this, s);
  const [lo, hi] = relief.range(s.center.x, s.center.z, s.radius), m = (lo + hi) / 2;
  ball.center.set(s.center.x, s.center.y + m - relief.at[0], s.center.z); ball.radius = s.radius + (hi - lo) / 2;
  return inFrame.call(this, ball);
};
const project = THREE.Vector3.prototype.project;
THREE.Vector3.prototype.project = function (camera) { this.y += relief.lift(this.x, this.z); return project.call(this, camera); };
const lamp = THREE.PointLight.prototype.updateMatrixWorld;
THREE.PointLight.prototype.updateMatrixWorld = function (force) { lamp.call(this, force); if (relief.on) { const m = this.matrixWorld.elements; m[13] += relief.lift(m[12], m[14]); } };

const eye = new THREE.Vector3(), dir = new THREE.Vector3();
let last = null;
/** Mỗi khung hình: mốc 0 trượt theo độ cao của đất dưới chân on (Kael), hay ở chỗ máy quay đang nhìn khi không có on (cảnh phim, F2). */
export function follow(camera, dt, on = null) {
  if (!relief.on) return;
  camera.getWorldDirection(dir); eye.copy(camera.position);
  const t = Math.min(Math.max(60, eye.y * 1.6), eye.y / Math.max(0.12, -dir.y)), x = eye.x + dir.x * t, z = eye.z + dir.z * t, to = on ? relief.h(on.x, on.z) : relief.h(x, z);
  if (!last || Math.hypot(x - last.x, z - last.z) > 25 || last.v !== relief.version) relief.at[0] = to; else relief.at[0] += (to - relief.at[0]) * (1 - Math.exp(-dt * 5));
  last = { x, z, v: relief.version };
}
/** Làm f khi thế giới tạm phẳng (vẽ hình nhỏ của vật ở gốc toạ độ). how 'phẳng': đất không nhô lên nhưng vẫn tô vách, đánh bóng sườn (chụp bản đồ thẳng từ trên xuống). */
export function level(f, how = null) {
  const was = [...relief.at];
  relief.at[1] = how && was[1] ? 2 : 0;
  try { return f(); } finally { relief.at.set(was); }
}
/** Tia nhìn (thế giới thật) đổi sang thế giới phẳng của mã: tìm chỗ tia chạm đất rồi hạ tia xuống đúng độ cao chỗ ấy. floor(x, z): mặt đất phẳng (đồi, núi đắp thêm). */
export function flatten(ray, floor = () => 0) {
  if (!relief.on || ray.direction.y > -0.02) return ray;
  const { origin: o, direction: d } = ray, over = (t) => o.y + d.y * t - relief.lift(o.x + d.x * t, o.z + d.z * t) - floor(o.x + d.x * t, o.z + d.z * t), top = 45, end = (o.y + 60) / -d.y;
  let a = Math.max(0, (o.y - top) / -d.y), b = a;
  const step = Math.max(0.5, (end - a) / 400);
  while (b < end && over(b) > 0) { a = b; b += step; }
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; }
  o.y -= relief.lift(o.x + d.x * b, o.z + d.z * b);
  return ray;
}
