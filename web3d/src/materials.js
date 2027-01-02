// Vật liệu dùng chung: texture pixel art (lọc nearest), cỏ chiếu theo toạ độ thế giới, sprite lay theo gió,
// và lỗ nhìn xuyên (cây/vách che Kael thì thưa dần quanh Kael, thay cho việc làm mờ cả khối như bản Godot).
import * as THREE from 'three';
import { SOI, SOI_GLSL } from './engine/soi.js';

export const BASE = './assets/';
export const ASSET_V = typeof __ASSET_VER__ !== 'undefined' ? `?b=${__ASSET_VER__}` : '';
const loader = new THREE.TextureLoader();
const cache = new Map();

/** Uniform dùng chung cho mọi shader: thời gian, vị trí Kael trên màn hình (pixel), z của Kael, bán kính lỗ nhìn. */
export const shared = {
  uTime: { value: 0 },
  uPlayerScr: { value: new THREE.Vector2(-9999, -9999) },
  uPlayerZ: { value: 0 },
  uCutR: { value: 120 },
  uWet: { value: 0 },       // mặt đất ngoài trời ướt mưa tới đâu (map/weather.js)
  uChart: { value: 0 },     // 1 lúc chụp bản đồ (map/chart.js): mọi mặt nước một màu phẳng, không sóng, không bọt, không soi bóng
  uSwell: { value: 1 },     // sóng biển to nhỏ theo gió
  uLitCap: { value: 99 },   // trong nhà: chặn đèn gần làm cháy trắng nhân vật
  uPlayerPos: { value: new THREE.Vector3() },
  // ô đất người chơi đã sửa trong chế độ xây dựng (map/terrain.js): mặt đất gốc ở các ô này không vẽ
  uDig: { value: Object.assign(new THREE.DataTexture(new Float32Array(2), 1, 1, THREE.RGFormat, THREE.FloatType), { needsUpdate: true }) },
  uDigPage: { value: Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true }) },
  uDigRect: { value: new THREE.Vector4(0, 0, 0, 0) },
};
/** uDig: các trang 16 x 16 ô 0,5 m; uDigPage: mảng 8 m nào dùng trang nào (map/digmask.js). */
export const DIG_PARS = `uniform sampler2D uDig; uniform sampler2D uDigPage; uniform vec4 uDigRect;
vec4 dig_at(vec2 p) {
  vec2 c = (p - uDigRect.xy) / 8.0;
  if (c.x < 0.0 || c.y < 0.0 || c.x >= uDigRect.z || c.y >= uDigRect.w) return vec4(0.0);
  vec2 t = texelFetch(uDigPage, ivec2(c), 0).rg * 255.0 + 0.5;
  int n = int(t.x) + 256 * int(t.y);
  if (n == 0) return vec4(0.0);
  return texelFetch(uDig, ivec2(n % 128, n / 128) * 16 + ivec2(fract(c) * 16.0), 0);
}`;
/** GLSL: bỏ điểm mặt đất gốc tại toạ độ thế giới `p` nếu ô đó đã được đắp / đào. */
export const digCut = (p) => `{ vec2 dg = dig_at(${p}.xz).rg; if (dg.r > 0.5 && ${p}.y - dg.g < 0.6 && dg.g - ${p}.y < max(0.6, dg.r)) discard; }`;
/** Vách, mép cỏ và mặt nước của suối cũ: chỉ cắt phần nằm trong lòng sông vừa đào. */
export const digCutLow = (p) => `{ vec2 dg = dig_at(${p}.xz).rg; if (dg.r > 0.5 && ${p}.y - dg.g < 0.06 && dg.g - ${p}.y < dg.r) discard; }`;
/** Mặt nước suối cũ: `dug` = 1 trong ô nước mới (để mép tan vào nước mới); nước mới thấp hơn thì bỏ hẳn. */
export const digStream = (p) => `float dug = 0.0; { vec4 dg = dig_at(${p}.xz); if (dg.r > 0.5) { if (${p}.y - dg.b > 0.04) discard; dug = 1.0; } }`;

export function srgb(r, g, b) { return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace); }

export function tex(path, repeat = false) {
  const key = path + (repeat ? '#r' : '');
  if (cache.has(key)) return cache.get(key);
  const image = repeat ? cache.get(path)?.image : null;
  const t = image?.width ? new THREE.Texture(image) : loader.load(BASE + path + ASSET_V);
  if (image?.width) t.needsUpdate = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = repeat ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = repeat;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

/** Tải trước toàn bộ ảnh, trả về Promise để biết kích thước sprite trước khi dựng cảnh. */
export function preload(paths) {
  return Promise.all(paths.map((p) => new Promise((res, rej) => {
    const t = tex(p);
    if (t.image && t.image.width) return res(t);
    loader.load(BASE + p + ASSET_V, (img) => { t.image = img.image; t.needsUpdate = true; res(t); }, undefined, rej);
  })));
}

// ---------------------------------------------------------------- đoạn GLSL dùng chung
const OCC_PARS = /* glsl */`
uniform vec2 uPlayerScr;
uniform float uPlayerZ;
uniform float uCutR;
uniform float uTime;
varying float vOccZ;
float bayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  int i = int(q.x) + int(q.y) * 4;
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (m[i] + 0.5) / 16.0;
}
void occCut() {
  if (vOccZ > uPlayerZ + 0.35) {
    float d = length(gl_FragCoord.xy - uPlayerScr) / uCutR;
    float k = 1.0 - smoothstep(0.55, 1.0, d);
    if (k > 0.0 && bayer4(gl_FragCoord.xy) < k * 0.72) discard;
  }
}
`;

function withOcc(shader, perInstance) {
  Object.assign(shader.uniforms, shared);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vOccZ;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      ${perInstance ? 'vOccZ = (modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0)).z;'
    : 'vOccZ = (modelMatrix * vec4(transformed,1.0)).z;'}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + OCC_PARS)
    .replace('void main() {', 'void main() {\n  occCut();');
}

/** Vật liệu Lambert có lỗ nhìn xuyên khi khối che Kael (vách, mép cỏ). */
export function lambertOcc(opts, extra) {
  const m = new THREE.MeshLambertMaterial(opts);
  m.onBeforeCompile = (s) => { withOcc(s, false); if (extra) extra(s); };
  return m;
}

/** Cỏ mặt đất / mặt tầng: texture lặp theo toạ độ thế giới (4 m một ô), có bóng mây trôi nhẹ. */
export function groundMat(occ = false) {
  const m = new THREE.MeshLambertMaterial({ map: tex('hd2d/octo/grass_top.png', true) });
  m.onBeforeCompile = (s) => {
    if (occ) withOcc(s, false); else Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWxz;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vec4 wq0 = modelMatrix * vec4(position, 1.0);
        vWxz = wq0.xz;
        vMapUv = wq0.xz * 0.25;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vWxz;\n${occ ? '' : 'uniform float uTime;'}
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 cq = floor(vWxz * 6.0) / 6.0 * 0.06 + vec2(uTime * 0.012, uTime * 0.006);
        float cloud = smoothstep(0.42, 0.7, vn(cq) * 0.7 + vn(cq * 2.3) * 0.3);
        diffuseColor.rgb *= 1.0 - 0.16 * cloud;`);
  };
  return m;
}

/** Đường mòn đất (chuyển từ trail_path.gdshader): mép lởm chởm theo ô pixel, viền đất ẩm, cỏ lấn mép. */
export function trailMat(width) {
  const m = new THREE.MeshLambertMaterial({ map: tex('hd2d/ground/dirt.png', true), side: THREE.DoubleSide });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
  const grass = srgb(0.36, 0.46, 0.22);
  const tint = srgb(1, 1, 1);
  const stone = srgb(0.62, 0.54, 0.39);
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrass = { value: grass };
    s.uniforms.uTint = { value: tint };
    s.uniforms.uStone = { value: stone };
    s.uniforms.uRoadW = { value: width };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;\nvarying vec2 vRib;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvW = (modelMatrix * vec4(position,1.0)).xyz;\nvRib = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec2 vRib;
        uniform vec3 uGrass; uniform vec3 uTint; uniform vec3 uStone;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        vec2 wq = floor(vW.xz * 24.0) / 24.0;
        float across = abs(vRib.x - 0.5) * 2.0;
        float edge_n = vn(wq * 1.7) * 0.22 + vn(wq * 5.3) * 0.10;
        float lim = 0.92 - edge_n;
        if (across > lim) discard;
        vec3 c = texture2D(map, wq / 2.6).rgb * uTint;
        float track = abs(across - 0.38 - 0.042 * sin((wq.x + wq.y) * 1.4));
        float worn = 1.0 - smoothstep(0.02, 0.15, track);
        c *= 1.0 - 0.095 * worn + 0.055 * sin(dot(wq, vec2(0.57, 0.87)));
        c = mix(c, uStone, 0.35 * step(0.972, h21(floor(wq * 12.0))));
        float rim = smoothstep(lim - 0.16, lim - 0.02, across);
        c = mix(c, c * 0.72, rim * 0.8);
        float tuft = step(0.62, vn(wq * 9.0)) * step(lim - 0.10, across);
        c = mix(c, uGrass, tuft);
        diffuseColor.rgb = c;`);
  };
  return m;
}

/** Màu nước sông trên bản đồ, đã nhân sẵn ánh nắng trưa vì suối có sẵn trong làng không chịu ánh sáng; khớp với RIVER trong map/overview.js. */
const CHART_UNLIT = 'vec3(0.20, 0.42, 0.42)';
/** Nước suối / thác (chuyển từ stream_water.gdshader). Không chịu ánh sáng, màu lượng tử theo ô pixel. */
export function waterMat(o = {}) {
  const lin = (c) => new THREE.Vector3(c.r, c.g, c.b);
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: shared.uTime, uChart: shared.uChart, ...SOI,
      deep: { value: lin(srgb(...(o.deep || [0.10, 0.28, 0.30]))) },
      shallow: { value: lin(srgb(...(o.shallow || [0.34, 0.58, 0.56]))) },
      foam: { value: lin(srgb(0.92, 0.97, 0.96)) },
      speed: { value: o.speed ?? 0.8 },
      edgeFoam: { value: o.edgeFoam ?? 0.45 },
      alphaMid: { value: o.alphaMid ?? 0.86 },
      light: { value: 1.0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uChart, speed, edgeFoam, alphaMid, light;
      uniform vec3 deep, shallow, foam;
      varying vec2 vUv;
      ${SOI_GLSL}
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      void main() {
        float t = uTime * speed;
        vec2 q = floor(vec2(vUv.x * 3.0, vUv.y) * 20.0) / 20.0;
        float across = abs(vUv.x - 0.5) * 2.0;
        float flow = vn(vec2(q.x * 3.0, q.y * 1.2 - t * 2.4)) * 0.6 + vn(vec2(q.x * 7.0, q.y * 3.0 - t * 4.0)) * 0.4;
        float streak = step(0.72, flow);
        float bank = smoothstep(0.62, 1.0, across + vn(q * 4.0 + vec2(0.0, -t)) * 0.25);
        vec3 c = mix(deep, shallow, across * 0.7 + flow * 0.3);
        c = mix(c, foam, max(streak * 0.55, bank * edgeFoam));
        c = floor(c * 14.0) / 14.0;
        gl_FragColor = vec4(c * light, mix(alphaMid, 0.98, bank));
        gSoi = 0.8 * (1.0 - 0.8 * bank); gl_FragColor = soi_mix(gl_FragColor);
        if (uChart > 0.5) gl_FragColor = vec4(${CHART_UNLIT}, 1.0);
      }`,
  });
}

// ---------------------------------------------------------------- sprite (cây, cỏ, bụi, đá)
// Cấu hình gió như SWAY_KEYS của bản Godot: [nghiêng cả khóm, độ lay tán (px), uv.y nơi thân bắt đầu, gợn lá]
const SWAY = {
  pine_: [0.0, 1.2, 0.88, 0.5], grass_clump: [0.155, 0, 1, 0], bush: [0, 0.8, 1, 0.4],
  fern: [0.08, 0, 1, 0], flower: [0.08, 0, 1, 0],
};

export function spriteMat(path) {
  const t = tex(path);
  const key = Object.keys(SWAY).find((k) => path.includes(k));
  const cfg = key ? SWAY[key] : [0, 0, 1, 0];
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    withOcc(s, true);
    s.uniforms.uSway = { value: cfg[0] };
    s.uniforms.uLeafV = { value: cfg[1] > 0.9 && path.includes('pine_') ? 1 : 0 };
    s.uniforms.uLeaf = { value: cfg[1] };
    s.uniforms.uTrunk = { value: cfg[2] };
    s.uniforms.uRipple = { value: cfg[3] };
    s.uniforms.uTexSize = { value: new THREE.Vector2(t.image.width, t.image.height) };
    s.uniforms.uTexSizeV = s.uniforms.uTexSize;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSway, uLeafV;\nvarying float vPhase;\nvarying float vFade;\nuniform float uTime;\nuniform vec3 uPlayerPos;\nuniform vec2 uTexSizeV;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 iw = (modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;
        vPhase = iw.x * 0.37 + iw.z * 0.23;
        // cây cao đứng giữa camera và Kael, hoặc sát camera, thì thưa đi (như bản Godot làm mờ cây che người chơi)
        vFade = 0.0;
        if (uLeafV > 0.0) {
          float dz = iw.z - uPlayerPos.z;
          float halfW = uTexSizeV.x * 0.5 * length(instanceMatrix[0].xyz);
          float cover = step(0.4, dz) * (1.0 - smoothstep(9.0, 11.0, dz)) * (1.0 - smoothstep(halfW * 0.8, halfW * 1.1, abs(iw.x - uPlayerPos.x)));
          float nearCam = smoothstep(6.5, 9.5, dz);
          vFade = max(cover, nearCam);
        }
        if (uSway > 0.0) {
          float hgt = max(position.y, 0.0);
          float breeze = uTime * 1.45 * 1.7 - vPhase;
          float gust = 0.80 + 0.20 * sin(uTime * 0.88 - vPhase * 0.6);
          float w = gust * (0.82 * sin(breeze) + 0.18 * sin(breeze * 2.35 + iw.z));
          transformed.x += w * uSway * hgt * uv.y;
        }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLeaf, uTrunk, uRipple;\nuniform vec2 uTexSize;\nvarying float vPhase;\nvarying float vFade;')
      .replace('#include <map_fragment>', `
        vec2 suv = vMapUv;
        if (uLeaf > 0.0) {
          float gy = 1.0 - suv.y;
          float row = floor(gy * uTexSize.y);
          float canopy = smoothstep(0.0, 1.0, clamp((uTrunk - gy) / 0.28, 0.0, 1.0));
          float w = sin(uTime * 1.45 + vPhase) * 0.7 + sin(uTime * 1.45 * 2.1 + vPhase * 1.3 + row * 0.05) * 0.3;
          float flutter = sin(uTime * 1.45 * 1.7 + row * 0.9 + vPhase * 3.0) * uRipple;
          float shift = floor((w * uLeaf + flutter) * canopy + 0.5);
          suv.x -= shift / uTexSize.x;
        }
        diffuseColor *= texture2D(map, suv);
        if (vFade > 0.0 && bayer4(gl_FragCoord.xy) < vFade * 0.72) discard;`);
  };
  const depth = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  return { mat: m, depth };
}

/**
 * Gom sprite cùng ảnh thành một InstancedMesh: mặt phẳng đứng quay về camera (+z) như Sprite3D của Godot,
 * gốc toạ độ ở chân sprite (`foot` = số pixel từ mép dưới ảnh lên tới chân).
 */
export class SpriteBatch {
  constructor(scene) { this.scene = scene; this.groups = new Map(); }
  add(path, x, y, z, px, { foot = null, shadow = true, flip = false } = {}) {
    if (!this.groups.has(path)) this.groups.set(path, { items: [], shadow: false });
    const g = this.groups.get(path);
    g.items.push({ x, y, z, px, foot, flip });
    g.shadow = g.shadow || shadow;
  }
  build() {
    const dummy = new THREE.Object3D();
    for (const [path, g] of this.groups) {
      const t = tex(path);
      const w = t.image.width, h = t.image.height;
      // Godot add_prop_spr: tâm sprite cao 0.46*h pixel so với gốc => chân nằm dưới gốc 0.04*h
      const foot0 = g.items[0].foot ?? 0.04 * h;
      const geo = new THREE.PlaneGeometry(w, h).translate(0, h * 0.5 - foot0, 0);
      const { mat, depth } = spriteMat(path);
      const im = new THREE.InstancedMesh(geo, mat, g.items.length);
      im.customDepthMaterial = depth;
      im.castShadow = g.shadow;
      im.receiveShadow = true;
      g.items.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.scale.set(it.px * (it.flip ? -1 : 1), it.px, it.px);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.frustumCulled = false;
      im.name = 'spr:' + path;
      this.scene.add(im);
    }
  }
}

/** Ánh sáng ấm và tông phim làm nhạt màu, xám nét viền: trả lại chút đậm nhạt cho hình nhân vật. Dựa vào màu gốc nên đêm vẫn tối tự nhiên. */
export const crispSprite = (frag) => frag.replace('#include <opaque_fragment>', `{
    float paintY = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), litY = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    outgoingLight = max(mix(vec3(litY), outgoingLight, 1.14), 0.0) * mix(0.6, 0.92, smoothstep(0.0, 0.05, paintY));
  }
  #include <opaque_fragment>`);
