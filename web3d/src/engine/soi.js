// Nước soi bóng: mọi mặt nước (suối, sông, biển, hào, đài phun, giếng, vũng) in lại cảnh vật quanh nó.
// Mỗi khung hình vẽ xong thì chép lại màu và độ sâu ở nửa cỡ (Echo). Khung sau, từng điểm nước phóng một tia nảy lên khỏi mặt nước, dò theo độ sâu ấy tới vật đầu tiên rồi lấy màu của vật.
// Vật liệu muốn soi bóng: defines.SOI, uniform SOI, và đặt gSoi (0..1) trong shader; wantSoi() lo hai việc đầu. Đoạn GLSL nằm ở các mảnh chung common và fog_fragment.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { relief } from '../map/relief.js';
import { shared } from '../materials.js';

/** uSoi: có bật không, 1 / cỡ khung hình, giờ. uSoiView đổi từ mắt nhìn khung này sang khung trước. */
export const SOI = {
  tSoi: { value: null }, uSoi: { value: new THREE.Vector4(0, 1, 1, 0) },
  uSoiInv: { value: new THREE.Matrix4() }, uSoiView: { value: new THREE.Matrix4() }, uSoiP: { value: new THREE.Matrix4() },
};
/** gSoi: soi rõ tới đâu, gSoiRough: mặt nước xao động tới đâu. Khai báo sớm (mảnh common) để mã tô màu nào cũng đặt được. */
const SOI_VARS = 'float gSoi = 0.0, gSoiRough = 1.0;';
export const SOI_PARS = /* glsl */`
uniform highp sampler2D tSoi; uniform highp vec4 uSoi; uniform highp mat4 uSoiInv, uSoiView, uSoiP;
vec3 soi_at(vec3 v, out float z) { vec4 c = uSoiP * vec4(v, 1.0); z = -v.z; return vec3(c.xy / c.w * 0.5 + 0.5, z); }
/** Màu c của mặt nước pha thêm bóng soi. */
vec4 soi_mix(vec4 c) {
  highp vec4 h = uSoiInv * vec4(gl_FragCoord.xy * uSoi.yz * 2.0 - 1.0, gl_FragCoord.z * 2.0 - 1.0, 1.0);
  highp mat3 V = mat3(viewMatrix);
  highp vec3 w = cameraPosition + (h.xyz / h.w) * V;
  gSoi *= smoothstep(0.85, 0.97, abs(normalize(cross(dFdx(w), dFdy(w))).y));      // thác, dốc nước đổ thì không soi
  if (gSoi < 0.01 || uSoi.x < 0.5) return c;
  // cùng cỡ điểm ảnh với hoa văn của nước
  w.xz = (floor(w.xz * 20.0) + 0.5) / 20.0;
  highp vec3 p = V * (w - cameraPosition);
  float t = uSoi.w;
  vec2 s = vec2(sin(w.x * 2.3 + w.z * 5.1 + t * 1.7) + 0.6 * sin(w.x * 6.1 - w.z * 9.7 - t * 2.3), sin(w.z * 3.7 - w.x * 1.3 + t * 1.3) + 0.6 * sin(w.z * 8.9 + w.x * 4.3 + t * 2.1)) * 0.022 * gSoiRough;
  highp vec3 r = reflect(normalize(w - cameraPosition), normalize(vec3(s.x, 1.0, s.y)));
  r.y = max(r.y, 0.06);
  highp vec3 a = (uSoiView * vec4(p, 1.0)).xyz, d = mat3(uSoiView) * V * normalize(r);
  float at = 0.06, len = 0.09, z, was = -a.z, hit = 0.0;
  for (int i = 0; i < 22; i++) {
    at += len;
    vec3 q = soi_at(a + d * at, z);
    if (z < 0.2 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) break;
    float over = z - textureLod(tSoi, q.xy, 0.0).a;
    if (over > 0.0 && over < abs(z - was) + 0.3) { hit = 1.0; break; }
    was = z; len *= 1.19;
  }
  if (hit < 0.5) return c;
  float lo = at - len, hi = at;
  for (int i = 0; i < 4; i++) { float m = (lo + hi) * 0.5; vec3 q = soi_at(a + d * m, z); if (z > textureLod(tSoi, q.xy, 0.0).a) hi = m; else lo = m; }
  vec3 q = soi_at(a + d * hi, z);
  vec4 pic = textureLod(tSoi, q.xy, 0.0);
  vec2 e = smoothstep(vec2(0.0), vec2(0.05, 0.09), min(q.xy, 1.0 - q.xy));
  // vật càng cao càng xa thì bóng càng nhạt
  float k = gSoi * e.x * e.y * (1.0 - smoothstep(7.0, 19.0, hi));
  return vec4(mix(c.rgb, min(pic.rgb, vec3(1.6)) * vec3(0.8, 0.93, 0.97), k), max(c.a, k));
}
`;
const C = THREE.ShaderChunk;
C.common += `\n#ifdef SOI\n${SOI_VARS}\n#endif\n`;
C.fog_pars_fragment += `\n#ifdef SOI\n${SOI_PARS}\n#endif\n`;
C.fog_fragment += '\n#ifdef SOI\ngl_FragColor = soi_mix( gl_FragColor );\n#endif\n';
/** Cho vật liệu m soi bóng; glsl: đoạn đặt gSoi, chạy ngay sau khi tính xong màu nền. */
export function wantSoi(m, glsl = '') {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey, own = Object.hasOwn(m, 'customProgramCacheKey');
  m.defines = { ...m.defines, SOI: 1 };
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, SOI);
    if (glsl) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n#ifdef SOI\n${glsl}\n#endif`);
  };
  m.customProgramCacheKey = () => `soi ${glsl}|` + (own ? key.call(m) : prev.toString());
  return m;
}
/** Đoạn GLSL cho ShaderMaterial tự viết: chèn trước main(), rồi gọi soi_mix(màu). */
export const SOI_GLSL = `${SOI_VARS}\n${SOI_PARS}`;

const COPY = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`uniform sampler2D tColor; uniform highp sampler2D tDepth; uniform vec2 nf; varying vec2 vUv;
    void main(){ float z = texture2D(tDepth, vUv).r; gl_FragColor = vec4(min(texture2D(tColor, vUv).rgb, vec3(8.0)), nf.x * nf.y / (nf.y - z * (nf.y - nf.x))); }`,
};

/** Đứng ngay sau lượt vẽ cảnh: giữ lại màu và độ sâu cho khung hình sau. */
export class Echo extends Pass {
  constructor(composer, scenePass) {
    super();
    this.needsSwap = false; this.scenePass = scenePass; this.view = new THREE.Matrix4(); this.at = 0; this.of = null;
    for (const t of [composer.renderTarget1, composer.renderTarget2]) t.depthTexture = new THREE.DepthTexture(t.width, t.height);
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.mat = new THREE.ShaderMaterial({ ...COPY, uniforms: { tColor: { value: null }, tDepth: { value: null }, nf: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.mat); this.quad._mesh.frustumCulled = false;
    const draw = scenePass.render;
    // chỉ lượt vẽ chính mới soi; ảnh chụp bản đồ, hình nhỏ trong F2 dùng máy quay khác nên không
    scenePass.render = (...a) => { this.aim(); draw.apply(scenePass, a); SOI.uSoi.value.x = 0; };
  }
  aim() {
    const cam = this.scenePass.camera, U = SOI, ok = this.of === this.scenePass.scene && cam.isPerspectiveCamera;
    U.uSoi.value.set(ok ? 1 : 0, 1 / this.w, 1 / this.h, shared.uTime.value);
    if (!ok) return;
    if (!cam.parent) cam.updateMatrixWorld();
    // mốc cao độ của mặt đất trượt theo Kael (bend.js), nên khung trước và khung này lệch nhau chút ít
    U.uSoiInv.value.copy(cam.projectionMatrixInverse); U.uSoiView.value.makeTranslation(0, relief.at[0] - this.at, 0).multiply(cam.matrixWorld).premultiply(this.view); U.tSoi.value = this.rt.texture;
  }
  setSize(w, h) { this.w = w; this.h = h; this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.of = null; }
  render(renderer, _, from) {
    const cam = this.scenePass.camera, U = this.mat.uniforms;
    U.tColor.value = from.texture; U.tDepth.value = from.depthTexture; U.nf.value.set(cam.near, cam.far);
    renderer.setRenderTarget(this.rt); this.quad.render(renderer);
    this.view.copy(cam.matrixWorldInverse); SOI.uSoiP.value.copy(cam.projectionMatrix); this.at = relief.at[0]; this.of = this.scenePass.scene;
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.quad.dispose(); }
}
