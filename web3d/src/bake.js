// Nạp thế giới Chương 1 đã "nướng" từ bản Godot (tests/bake_world.gd -> bake/world.json + world.bin.gz)
// và dựng lại bằng three.js: lưới, vật liệu (kể cả các shader riêng của game), sprite, đèn, va chạm.
import * as THREE from 'three';
import { BEND, BEND_PARS, BEND_ROCK } from './engine/bend.js';
import { wantSoi } from './engine/soi.js';
import { boneMesh } from './map/bones.js';
import { shiftVillage } from './map/village.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tex, srgb, shared, BASE, DIG_PARS, digCut, digCutLow, digStream } from './materials.js';

const DIR = './bake/';
export const ROAD_TEX = 'hd2d/ground/dirt.png';     // mặt mọi con đường, cọ "Đường đất" (map/terrain.js) dùng chung

/** Tải world.json và world.bin.gz (giải nén ngay trong trình duyệt). */
/** Vật còn trong bản nướng nhưng phải bỏ: cụm đá, mảnh thác đầu suối phía tây làng (người chơi yêu cầu); cỏ trại cướp bị bản nướng dồn hết vào một điểm. */
const GONE = /\/WestSpring\/|\/@MultiMeshInstance3D@/;
/** Vách vô hình quanh từng khu của rừng cũ (giếng, trại, hang sói, vách đá…). Bản Godot chỉ bật vách của khu Kael đang đứng; ở đây đất liền một dải nên bỏ hẳn. */
export const isLimit = (n) => !!n.hidden && n.t === 'col' && n.box?.[1] === 4 && Math.max(n.box[0], n.box[2]) > 18 && Math.min(n.box[0], n.box[2]) < 1;
export async function loadBake() {
  const [j, bin] = await Promise.all([
    fetch(DIR + 'world.json').then((r) => r.json()),
    fetch(DIR + 'world.bin.gz').then(async (r) => {
      const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
      return new Response(ds).arrayBuffer();
    }),
  ]);
  j.nodes = j.nodes.filter((n) => !GONE.test(n.path));
  // mặt đường lát sỏi xám: người chơi yêu cầu bỏ, đổi sang đất nâu, một màu cho cả làng lẫn rừng
  for (const { params: p } of j.materials) if (p?.road_tex === 'hd2d/octo/gravel_path.png') { p.road_tex = ROAD_TEX; p.tint = [1, 1, 1, 1]; }
  // mặt các tầng đất trong làng lát ảnh cỏ rêu có vòng đá lặp lại: người chơi yêu cầu bỏ, thay bằng cỏ như nền thung lũng
  j.materials = j.materials.map((m) => (m.tex === 'hd2d/ground_moss.png' && m.uv1_scale[0] === 0.5 ? { cls: 'ShaderMaterial', shader: 'valley_floor.gdshader', render_priority: 0, params: { grass: 'hd2d/octo/grass_top.png', whole: true } } : m));
  return { ...shiftVillage(j), bin };
}

/** Tải sẵn hai file nặng vào bộ nhớ đệm trình duyệt (gọi lúc đánh boss) để qua Chương 1 nhanh hơn; lỗi thì bỏ qua, loadBake sẽ tải lại. */
export function prefetchBake() {
  for (const f of ['world.json', 'world.bin.gz']) fetch(DIR + f).then((r) => r.arrayBuffer()).catch(() => {});
}

const f32 = (bin, [off, len]) => new Float32Array(bin, off, len / 4);
const i32 = (bin, [off, len]) => new Int32Array(bin, off, len / 4);

/** Ma trận thế giới từ basis + origin kiểu Godot. */
export function xfMatrix(a) {
  const m = new THREE.Matrix4();
  m.set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1);
  return m;
}

function texPath(t) {
  if (!t) return null;
  if (typeof t === 'string') return t.startsWith('gen/') ? '../bake/' + t : t;
  return null;
}
/** Texture lặp, lọc như khai báo trong shader Godot: nearest (không mipmap) hoặc nearest_mipmap. */
function texNR(t, mip = false) {
  const base = texOf(t, true);
  if (!base) return null;
  const key = mip ? '__nrm' : '__nr';
  if (base.userData[key]) return base.userData[key];
  const c = base.clone();
  c.needsUpdate = true;
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.magFilter = THREE.NearestFilter;
  c.minFilter = mip ? THREE.NearestMipmapNearestFilter : THREE.NearestFilter;
  c.generateMipmaps = mip;
  base.userData[key] = c;
  return c;
}
function texOf(t, repeat = false) {
  const p = texPath(t);
  return p ? tex(p, repeat) : null;
}

/** Khai báo uWet một lần dù hai lớp GLSL cùng cần. */
const WET = '#ifndef WET_U\n#define WET_U\nuniform float uWet;\n#endif\n';
const NOISE = /* glsl */`
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y);
}
${WET}vec3 forest_shadow(vec2 world) {
  float woods = smoothstep(21.0,48.0,length(world - vec2(37.0, 0.0)));
  vec2 q = world*vec2(0.69,0.54);
  float gaps = sin(q.x+0.71*q.y) + 0.73*cos(q.y*1.9-q.x*0.42);
  gaps += 0.39*sin(q.x*3.1+q.y*2.3+0.18*sin(uTime*0.48));
  float shade = (1.0-smoothstep(-1.25,0.32,gaps))*woods;
  vec3 lit = mix(vec3(1.0),vec3(0.64,0.72,0.85),shade);
  if (uWet > 0.001) {   // đất ướt sẫm lại, chỗ trũng đọng vũng loang mép theo điểm ảnh
    vec2 px = floor(world * 24.0) / 24.0;
    float n = vnoise(px * 0.55 + 7.0) * 0.7 + vnoise(px * 1.9) * 0.3, pool = step(1.0 - uWet * 0.31, n), rim = step(1.0 - uWet * 0.335, n) - pool;
    lit *= mix(vec3(1.0), vec3(0.74, 0.78, 0.84), uWet);
    lit *= mix(vec3(1.0), vec3(0.78, 0.92, 1.12), pool) * (1.0 - rim * 0.22);
    #ifdef SOI
    gSoi = pool * 0.6; gSoiRough = 0.5;
    #endif
    lit += pool * 0.35 * step(0.80, vnoise(vec2(px.x * 1.3, px.y * 7.0) + uTime * 0.35));
  }
  return lit;
}`;

const cut = (ground) => ({ low: digCutLow, stream: digStream })[ground] ?? digCut;

/**
 * Vật liệu Lambert với đoạn GLSL thay cho phần lấy màu (diffuseColor) — cách chuyển các shader spatial của Godot.
 * body: GLSL đặt `diffuseColor` (và có thể discard / cộng `emis`). Có sẵn vUv, vWpos, vCol, uTime và uniform riêng.
 */
export function customLambert(uniforms, body, { side = THREE.FrontSide, transparent = false, vcol = false, vertex = '', ground = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ side, transparent });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uniforms);
    const decl = Object.keys(uniforms).map((k) => {
      const v = uniforms[k].value;
      const ty = v?.isDataArrayTexture ? 'highp sampler2DArray' : v?.isTexture ? 'sampler2D' : v?.isVector4 ? 'vec4' : v?.isVector3 || v?.isColor ? 'vec3' : v?.isVector2 ? 'vec2' : typeof v === 'boolean' ? 'bool' : 'float';
      return `uniform ${ty} ${k};`;
    }).join('\n');
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vUv0; varying vec3 vWpos; varying vec4 vCol0; uniform float uTime;\n${decl}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvUv0 = vec2(uv.x, 1.0 - uv.y);\n${vcol ? 'vCol0 = vec4(color.rgb, 1.0);' : 'vCol0 = vec4(1.0);'}\n${vertex}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWpos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWpos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vUv0; varying vec3 vWpos; varying vec4 vCol0; uniform float uTime;\n${decl}\n${ground ? DIG_PARS : ''}\n${NOISE}${BEND_ROCK}`)
      .replace('#include <map_fragment>', `vec3 emis = vec3(0.0);\n${ground ? cut(ground)('vWpos') : ''}\n${body}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += emis;');
  };
  if (vcol) m.vertexColors = true;
  // three gộp shader theo nội dung onBeforeCompile (giống hệt nhau ở đây), nên phải tự đặt khoá theo phần GLSL riêng
  m.customProgramCacheKey = () => body + vertex + ground;
  return body.includes('gSoi') || body.includes('forest_shadow(') ? wantSoi(m) : m;
}

/**
 * Lỗ nhìn xuyên: phần nhà / cây / vách nằm giữa camera và Kael thưa dần quanh cậu (thay cho việc làm mờ cả khối
 * như _update_house_occlusion... của bản Godot). Chỉ cắt phần cao hơn bàn chân Kael nên mặt đất không bao giờ thủng.
 */
/** Vách, mép cỏ của khe suối: chỉ khoét phần chìm trong lòng sông mới đào. */
const BANK_TEX = /octo\/(cliff_roots|grass_lip)/;
const GROUND_TEX = /octo\/(grass_top|gravel_path)|hd2d\/(cobble|road_dirt|dirt_path|ground_moss|soil_garden)/;
export function seeThrough(m, ground = false) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey, own = Object.hasOwn(m, 'customProgramCacheKey');
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    Object.assign(s.uniforms, { uPlayerScr: shared.uPlayerScr, uPlayerPos: shared.uPlayerPos, uCutR: shared.uCutR, uDig: shared.uDig, uDigPage: shared.uDigPage, uDigRect: shared.uDigRect, uWet: shared.uWet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOccP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vOccP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vOccP = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${ground ? DIG_PARS : ''}
      varying vec3 vOccP;
${WET}uniform vec2 uPlayerScr; uniform vec3 uPlayerPos; uniform float uCutR;
      float occBayer(vec2 p) {
        ivec2 q = ivec2(mod(floor(p), 4.0));
        float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        return (m[q.x + q.y * 4] + 0.5) / 16.0;
      }`).replace('void main() {', `void main() {
      ${ground ? cut(ground)('vOccP') : ''}
      if (vOccP.z > uPlayerPos.z + 0.35 && vOccP.y > uPlayerPos.y + 0.35) {
        // mái và tầng trên của nhà khoét rộng hơn hẳn, để đi sau nhà vẫn thấy đường
        float occR = uCutR * (1.0 + 1.5 * smoothstep(1.6, 2.4, vOccP.y - uPlayerPos.y));
        float occK = 1.0 - smoothstep(0.55, 1.0, length(gl_FragCoord.xy - uPlayerScr) / occR);
        if (occK > 0.0 && occBayer(gl_FragCoord.xy) < occK * 0.88) discard;
      }`);
    if (ground) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.78, 0.84), uWet);');
  };
  m.customProgramCacheKey = () => (ground ? `occ${ground}|` : 'occ|') + (own ? key.call(m) : prev?.toString() ?? '');
  return m;
}

const P = (params, k, d) => (params[k] === null || params[k] === undefined ? d : params[k]);
const C4 = (a, d) => { const v = a ?? d; return new THREE.Vector4(...v); };
const COL = (a, d) => { const v = a ?? d; return srgb(v[0], v[1], v[2]); };

function shaderMaterial(d) {
  const p = d.params || {};
  switch (d.shader) {
    case 'trail_path.gdshader':
    case 'road_path.gdshader': {
      const road = !!d.shader.startsWith('road');
      const u = {
        road_tex: { value: texNR(p.road_tex) }, road_w: { value: P(p, 'road_w', road ? 2.8 : 2.6) }, road_len: { value: P(p, 'road_len', 10) },
        tint: { value: COL(p.tint, [1, 1, 1]) }, grass_col: { value: COL(p.grass_col, [0.36, 0.46, 0.22]) }, px_per_m: { value: P(p, 'px_per_m', 24) },
        junctions: { value: texOf(p.junctions) || new THREE.Texture() }, mask_rect: { value: C4(p.mask_rect, [0, 0, 0, 0]) },
      };
      if (p.junctions && u.junctions.value?.image) {
        const jt = u.junctions.value.clone();
        jt.flipY = false; jt.magFilter = jt.minFilter = THREE.LinearFilter; jt.colorSpace = THREE.NoColorSpace; jt.generateMipmaps = false; jt.needsUpdate = true;
        u.junctions.value = jt;
      }
      // Mép đường mềm (người chơi muốn tự nhiên, không bậc pixel): mép tính trên toạ độ liên tục,
      // nhoè dần vào cỏ bằng alpha; lòng đường vẫn lấy texture theo ô pixel như Godot.
      const edge = /* glsl */`
        // mép mềm: lỗ thưa dần trên lưới rất mịn (≈2 cm) thay cho bậc pixel 4 cm, nên mép tan vào cỏ
        float feather = smoothstep(lim - 0.12, lim, d);
        if (hsh(floor(ws * 56.0)) < feather) discard;
        c = mix(c, c * 0.76, smoothstep(lim - 0.32, lim - 0.04, d) * 0.7);
        c = mix(c, grass_col * 0.8, smoothstep(0.55, 0.75, vnoise(ws * 6.0)) * smoothstep(lim - 0.2, lim - 0.02, d) * 0.7);`;
      const body = road ? /* glsl */`
        vec2 m = vec2(vUv0.x * road_len, vUv0.y * road_w);
        vec2 ws = vWpos.xz;
        vec2 wq = floor(ws * px_per_m) / px_per_m;
        float across = abs(m.y - road_w * 0.5) / (road_w * 0.5);
        float end_d = min(m.x, road_len - m.x);
        float cap = clamp(1.0 - end_d / (road_w * 0.5), 0.0, 1.0);
        float d = length(vec2(across, cap));
        float lim = 0.86 - (vnoise(ws * 1.7) * 0.22 + vnoise(ws * 5.3) * 0.08);
        vec3 c = texture2D(road_tex, vec2(wq.x, -wq.y) / 2.6).rgb * tint;
        ${edge}
        diffuseColor.rgb = c;` : /* glsl */`
        vec2 ws = vWpos.xz;
        vec2 wq = floor(ws * px_per_m) / px_per_m;
        float across = abs(vUv0.x - 0.5) * 2.0;
        if (mask_rect.z != 0.0) { vec2 mm = (ws - mask_rect.xy) / mask_rect.zw; across = sqrt(max(0.0, 1.0 - texture2D(junctions, mm).r)); }
        float d = across;
        float lim = 0.92 - (vnoise(ws * 1.7) * 0.22 + vnoise(ws * 5.3) * 0.08);
        vec3 c = texture2D(road_tex, vec2(wq.x, -wq.y) / 2.6).rgb * tint;
        float track = abs(across-0.38-0.042*sin((ws.x+ws.y)*1.4));
        c *= 1.0-0.095*(1.0-smoothstep(0.02,0.15,track))+0.055*sin(dot(ws,vec2(0.57,0.87)));
        c = mix(c,vec3(0.62,0.54,0.39)*vec3(0.62,0.54,0.39),0.35*step(0.972,hsh(floor(wq*12.0))));
        ${edge}
        diffuseColor.rgb = c * forest_shadow(vWpos.xz);`;
      const m = customLambert(u, body, { side: THREE.DoubleSide, ground: true });
      m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
      return m;
    }
    case 'valley_floor.gdshader': {
      const u = { tCliff: { value: texNR('hd2d/octo/cliff_roots.png', true) }, whole: { value: !!p.whole }, grass: { value: texNR(p.grass, true) }, channel: { value: !!p.channel }, coast_open: { value: !!p.coast_open }, drought: { value: P(p, 'drought', 0) }, grove_loss: { value: P(p, 'grove_loss', 0) } };
      return customLambert(u, /* glsl */`
        if (!whole && !channel && vWpos.x > -32. && vWpos.x < -2. && vWpos.z > 18. && vWpos.z < 76.) discard;
        if (coast_open && vWpos.z > 43.25 && vWpos.x > -28.0) discard;
        diffuseColor.rgb = texture2D(grass, vec2(vWpos.x, -vWpos.z) * 0.25).rgb;
        diffuseColor.rgb = bend_rock(diffuseColor.rgb, tCliff, vWpos.xz, (vnoise(vWpos.xz * 1.7) - 0.5) * 0.3) * forest_shadow(vWpos.xz);
        if (channel) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.12,.064)*vec3(.19,.12,.064)*(.86+.4*diffuseColor.r), 1.-smoothstep(.46,.99,vCol0.g));`, { vcol: true, ground: true });
    }
    case 'stream_water.gdshader': {
      const u = {
        deep: { value: COL(p.deep, [0.13, 0.30, 0.36]) }, shallow: { value: COL(p.shallow, [0.38, 0.66, 0.66]) }, foam_col: { value: COL(p.foam_col, [0.92, 0.97, 0.96]) },
        speed: { value: P(p, 'speed', 0.8) }, px_per_m: { value: P(p, 'px_per_m', 20) }, edge_foam: { value: P(p, 'edge_foam', 0.45) }, alpha_mid: { value: P(p, 'alpha_mid', 0.86) },
      };
      return customLambert(u, /* glsl */`
        float t = uTime * speed;
        vec2 q = floor(vec2(vUv0.x * 3.0, vUv0.y) * px_per_m) / px_per_m;
        float across = abs(vUv0.x - 0.5) * 2.0;
        float flow = vnoise(vec2(q.x * 3.0, q.y * 1.2 - t * 2.4)) * 0.6 + vnoise(vec2(q.x * 7.0, q.y * 3.0 - t * 4.0)) * 0.4;
        float bank = smoothstep(0.62, 1.0, across + vnoise(q * 4.0 + vec2(0.0, -t)) * 0.25);
        vec3 c = mix(deep, shallow, across * 0.7 + flow * 0.3);
        c = mix(c, foam_col, max(step(0.72, flow) * 0.55, bank * edge_foam * (1.0 - dug)));
        diffuseColor = vec4(c, mix(alpha_mid, 0.98, bank) * (1.0 - dug * smoothstep(0.35, 0.85, across)));
        gSoi = 0.8 * (1.0 - 0.8 * smoothstep(0.42, 0.7, c.r + 0.2));      // bọt trắng thì không soi
        gSoiRough = 0.8;`, { side: THREE.DoubleSide, transparent: true, ground: 'stream' });
    }
    case 'dawn_pool.gdshader': {
      const u = { blossom: { value: texOf(p.blossom) } };
      return customLambert(u, /* glsl */`
        vec2 p = floor(vUv0 * vec2(260.,156.))/vec2(260.,156.);
        vec2 q = p*2.-1.;
        float r = length(q)+0.018*sin(21.*q.x+12.*q.y)+0.015*sin(18.*q.y);
        if (r>1.) discard;
        float w = sin(84.*p.y+uTime*1.5+sin(p.x*15.))+0.55*sin(p.y*142.-uTime*2.+p.x*12.);
        vec3 c = mix(vec3(0.022,0.121,0.157),vec3(0.11,0.42,0.37),smoothstep(0.5,0.96,r));
        vec4 petals = texture2D(blossom,clamp(vec2((p.x-0.23)*1.45+0.012*w,1.0-(p.y*1.45+0.16+0.018*w)),vec2(0.),vec2(1.)));
        c = mix(c,petals.rgb*vec3(0.77,0.81,0.88),petals.a*0.54);
        c += vec3(0.52,0.62,0.56)*smoothstep(1.31,1.54,w)*smoothstep(0.12,0.57,p.y);
        c = mix(c,vec3(0.27,0.26,0.14),smoothstep(0.92,0.99,r));
        diffuseColor.rgb = c*c; gSoi = 0.5; gSoiRough = 0.6;`, { side: THREE.DoubleSide });
    }
    case 'lantern_glass.gdshader': {
      const u = { burn: { value: P(p, 'burn', 0) }, phase: { value: P(p, 'phase', 0) } };
      const m = customLambert(u, /* glsl */`
        float height = vUv0.y;
        float pane = fract(vUv0.x*6.0);
        float shimmer = 0.96+0.027*sin(uTime*6.1+phase)+0.013*sin(uTime*10.7-phase);
        float core = 1.0-smoothstep(0.01,0.49,abs(height-0.54));
        float glint = 1.0-smoothstep(0.0,0.12,abs(pane+height*0.32-0.43));
        float edge = smoothstep(0.0,0.14,min(pane,1.0-pane));
        diffuseColor.rgb = mix(vec3(0.14,0.10,0.056),vec3(0.53,0.38,0.19),edge)+vec3(0.22,0.22,0.18)*glint;
        emis = mix(vec3(1.0,0.29,0.055),vec3(1.0,0.79,0.39),core)*burn*shimmer*(0.42+1.28*core)*mix(0.48,1.0,edge);`);
      m.userData.lantern = u;
      return m;
    }
    case 'dawn_air.gdshader': {
      const h = p.hue ?? [1, 1, 1, 0.15];
      const m = new THREE.ShaderMaterial({
        uniforms: { hue: { value: new THREE.Vector4(...h) }, phase: { value: P(p, 'phase', 0) }, mist: { value: !!p.mist }, uTime: shared.uTime, ...BEND },
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: BEND_PARS + 'varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); w.y += bend(modelMatrix[3].xz); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: /* glsl */`
          uniform vec4 hue; uniform float phase; uniform bool mist; uniform float uTime; varying vec2 vUv;
          void main(){
            float t = uTime*0.21+phase;
            vec2 p = vec2(vUv.x, 1.0 - vUv.y)*2.0-1.0;
            float fade = 1.0-smoothstep(0.52,1.0,abs(p.y));
            float field;
            if(mist){ float drift = p.y+0.19*sin(4.0*p.x+t)+0.1*cos(7.0*p.x-t*0.6); field = (1.0-smoothstep(0.0,1.0,length(vec2(p.x,drift))))*(0.72+0.18*sin(p.x*8.0+t)); }
            else { float x = p.x+0.065*sin(t); float bands = 0.68+0.18*sin(13.0*x+t)+0.10*cos(29.0*x-t); field = (1.0-smoothstep(0.05,0.99,abs(x)))*bands; }
            gl_FragColor = vec4(hue.rgb * hue.a * field * fade, 1.0);
          }`,
      });
      m.userData.dayFx = true;
      return m;
    }
    case 'flame_sprite.gdshader': {
      const sheet = texOf(p.sheet);
      return new THREE.ShaderMaterial({
        uniforms: { sheet: { value: sheet }, frames: { value: P(p, 'frames', 8) }, fps: { value: P(p, 'fps', 9) }, boost: { value: P(p, 'boost', 1.35) }, uTime: shared.uTime, ...BEND },
        side: THREE.DoubleSide,
        vertexShader: BEND_PARS + /* glsl */`
          varying vec2 vUv; varying vec3 vNode;
          void main(){ vUv = uv; vNode = (modelMatrix * vec4(0.,0.,0.,1.)).xyz;
            vec4 mv = viewMatrix * vec4(vNode + vec3(0., bend(vNode.xz), 0.), 1.0); mv.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: /* glsl */`
          uniform sampler2D sheet; uniform float frames, fps, boost, uTime; varying vec2 vUv; varying vec3 vNode;
          void main(){
            float seed = fract(sin(dot(vNode.xz + vNode.y, vec2(12.9898, 78.233))) * 43758.5453);
            float f = mod(floor(uTime * fps * (0.85 + 0.3 * seed) + seed * frames), frames);
            vec4 c = texture2D(sheet, vec2((vUv.x + f) / frames, vUv.y));
            if (c.a < 0.5) discard;
            gl_FragColor = vec4(c.rgb * boost, 1.0);
            #include <colorspace_fragment>
          }`,
      });
    }
    default:
      return null;
  }
}

/** StandardMaterial3D của Godot -> vật liệu three (PBR như Godot: nhám, kim loại, bản đồ pháp tuyến nổi khối). */
function texFiltered(path, filter) {
  // filter Godot: 0 nearest, 1 linear, 2 nearest+mipmap, 3 linear+mipmap (dự án đặt texture nearest)
  const t = texOf(path, true);
  if (!t) return null;
  const key = '__f' + filter;
  if (t.userData[key]) return t.userData[key];
  const c = t.clone();
  c.needsUpdate = true;
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.magFilter = filter === 1 || filter === 3 ? THREE.LinearFilter : THREE.NearestFilter;
  c.minFilter = filter >= 2 ? (filter === 3 ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter) : c.magFilter;
  c.generateMipmaps = filter >= 2;
  c.anisotropy = filter >= 2 ? 4 : 1;
  t.userData[key] = c;
  return c;
}
function withUv(t, d) {
  if (!t) return null;
  const sc = d.uv1_scale || [1, 1, 1], of = d.uv1_offset || [0, 0, 0];
  if (d.uv1_triplanar || (sc[0] === 1 && sc[1] === 1 && !of[0] && !of[1])) return t;
  const m = t.clone();
  m.needsUpdate = true;
  m.repeat.set(sc[0], sc[1]);
  m.offset.set(of[0], -of[1]);
  return m;
}
function stdMaterial(d) {
  const t = texFiltered(d.tex, d.filter ?? 0);
  const map = withUv(t, d);
  const c = d.color || [1, 1, 1, 1];
  const opts = {
    map, color: srgb(c[0], c[1], c[2]), side: d.cull === 2 ? THREE.DoubleSide : d.cull === 1 ? THREE.BackSide : THREE.FrontSide,
    vertexColors: !!d.vcolor,
  };
  // transparency: 0 tắt, 1 alpha, 2 scissor, 3 hash, 4 depth prepass
  if (d.transparency === 1 || d.transparency === 4) { opts.transparent = true; opts.opacity = c[3]; opts.depthWrite = d.transparency === 4 || d.depth_draw === 1; }
  if (d.transparency === 2 || d.transparency === 3) opts.alphaTest = d.alpha_scissor ?? 0.5;
  if (d.blend === 1) { opts.blending = THREE.AdditiveBlending; opts.transparent = true; opts.depthWrite = false; }
  if (d.no_depth) opts.depthTest = false;
  let m;
  if (d.unshaded) m = new THREE.MeshBasicMaterial(opts);
  else {
    if (d.emission) { opts.emissive = srgb(d.emission[0], d.emission[1], d.emission[2]); opts.emissiveIntensity = d.emission_energy ?? 1; opts.emissiveMap = texOf(d.emission_tex); }
    opts.roughness = d.rough ?? 1;
    opts.metalness = d.metal ?? 0;
    if (d.normal_tex) {
      let nt = texOf(d.normal_tex, true);
      if (nt) {
        nt = nt.clone(); nt.needsUpdate = true; nt.colorSpace = THREE.NoColorSpace;
        nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true;
        opts.normalMap = withUv(nt, d);
        opts.normalScale = new THREE.Vector2(d.normal_scale ?? 1, -(d.normal_scale ?? 1));
      }
    }
    m = new THREE.MeshStandardMaterial(opts);
  }
  if (d.uv1_triplanar && t) {
    const sc = d.uv1_scale || [1, 1, 1];
    m.onBeforeCompile = (s) => {
      s.uniforms.triScale = { value: new THREE.Vector3(...sc) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriP; varying vec3 vTriN;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvTriP = (modelMatrix * vec4(transformed,1.0)).xyz; vTriN = normalize(mat3(modelMatrix) * objectNormal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriP; varying vec3 vTriN; uniform vec3 triScale;')
        .replace('#include <map_fragment>', `
          vec3 bw = pow(abs(vTriN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec3 tp = vTriP * triScale;
          vec4 tc = texture2D(map, tp.zy) * bw.x + texture2D(map, tp.xz) * bw.y + texture2D(map, tp.xy) * bw.z;
          diffuseColor *= tc;`);
    };
  }
  if (d.vcolor) {
    // Godot Compatibility đổ màu đỉnh thẳng vào không gian sRGB; three tính sáng tuyến tính nên đổi về linear
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      if (prev) prev.call(m, s, r);
      s.vertexShader = s.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\nvColor.rgb = mix(vColor.rgb / 12.92, pow((vColor.rgb + 0.055) / 1.055, vec3(2.4)), step(0.04045, vColor.rgb));\n#endif');
    };
    m.customProgramCacheKey = () => 'vcsrgb' + (d.uv1_triplanar ? 't' : '');
  }
  if (!d.unshaded && !m.transparent) seeThrough(m, GROUND_TEX.test(d.tex) || (BANK_TEX.test(d.tex) && 'low'));
  if (d.billboard) m.userData.billboard = d.billboard;
  return m;
}

/**
 * Cửa nhà trong wall_octo_front.png chỉ là hình vẽ phẳng. Dựng cửa gỗ nổi khối cùng kiểu khung cửa sổ
 * (_casement_mesh trong ch1_builders.gd): khung gỗ sồi sẫm, nẹp gỗ sáng, ván sơn cùng màu cửa chớp của nhà,
 * nẹp sắt, đinh và vòng nắm bằng đồng. Phủ kín chỗ cửa vẽ trên texture (đo theo pixel 256x256).
 */
const DOOR_PAINT = ['4e6044', '745040', '465660'];
const CASEMENT_TOP = 0.597; // đỉnh nẹp trên trong _casement_mesh
const DOOR_RECT = { x0: 20, x1: 113, y0: 98, y1: 252 };
function lin(hex, k = 0) {
  const c = new THREE.Color('#' + hex);
  if (k) c.lerp(new THREE.Color(1, 1, 1), k);
  // THREE.Color('#hex') đã đổi sRGB -> linear, đúng như srgb_to_linear() Godot ghi vào màu đỉnh;
  // vật liệu màu đỉnh ở đây đổi thêm một lần như bản Godot hiển thị
  return c;
}
let doorMat = null;
function doorMaterial() {
  if (doorMat) return doorMat;
  doorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  doorMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\nvColor.rgb = mix(vColor.rgb / 12.92, pow((vColor.rgb + 0.055) / 1.055, vec3(2.4)), step(0.04045, vColor.rgb));\n#endif');
  };
  doorMat.customProgramCacheKey = () => 'vcsrgb';
  seeThrough(doorMat);
  return doorMat;
}
function boxPart(parts, cx, cy, cz, sx, sy, sz, col) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  g.translate(cx, cy, cz);
  const n = g.attributes.position.count, ca = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  g.deleteAttribute('uv');
  parts.push(g);
}
function addDoorRelief(mesh, g, style, top) {
  g.computeBoundingBox();
  const b = g.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y;
  if (w <= 0 || h <= 0) return;
  // kích thước cục bộ của quad; nhà được phóng to bằng ma trận cha, nên đổi bề dày theo mét thật bằng tỉ lệ
  const lx = (px) => b.min.x + (px / 256) * w, ly = (py) => b.max.y - (py / 256) * h;
  const L = lx(DOOR_RECT.x0), R = lx(DOOR_RECT.x1), B = ly(DOOR_RECT.y1), W = R - L;
  // nẹp trên của cửa thẳng hàng với nẹp trên cửa sổ tầng trệt; không hạ thấp hơn cửa vẽ để khỏi lộ nó ra
  const T = Math.max(ly(DOOR_RECT.y0), top - W * 0.11 * 0.36), H = T - B, cx = (L + R) / 2, z0 = b.max.z;
  const oak = lin('493225'), trim = lin('926543'), iron = lin('332e2b'), brass = lin('c39b63'), paint = DOOR_PAINT[style % 3];
  const P = [];
  boxPart(P, cx, (T + B) / 2, z0 + 0.015, W, H, 0.03, oak);                         // lòng cửa
  const post = W * 0.11, inW = W - post * 2, n = 5, pw = inW / n;
  for (let i = 0; i < n; i++) {                                                     // ván dọc sơn màu, xen sáng tối
    const k = [0, 0.05, 0.02, 0.07, 0.03][i];
    boxPart(P, L + post + pw * (i + 0.5), B + (H - post * 0.9) / 2, z0 + 0.04, pw - 0.012, H - post * 0.9, 0.035, lin(paint, k));
  }
  for (const sx of [-1, 1]) boxPart(P, cx + sx * (W / 2 - post / 2), (T + B) / 2, z0 + 0.05, post, H, 0.09, trim); // trụ khung
  boxPart(P, cx, T - post * 0.35, z0 + 0.06, W * 1.12, post * 0.95, 0.13, oak);     // xà trên như mái cửa sổ
  boxPart(P, cx, T + post * 0.2, z0 + 0.07, W * 1.17, post * 0.32, 0.15, trim);
  boxPart(P, cx, B + 0.02, z0 + 0.1, W * 1.2, 0.05, 0.22, trim);                    // bậc cửa như bệ cửa sổ
  boxPart(P, cx, B - 0.02, z0 + 0.09, W * 1.08, 0.04, 0.18, oak);
  for (const fy of [0.27, 0.72]) {                                                  // nẹp sắt + đinh đồng
    const y = B + H * fy;
    boxPart(P, cx - inW * 0.06, y, z0 + 0.065, inW * 0.82, 0.045, 0.02, iron);
    for (let i = 0; i < 4; i++) boxPart(P, L + post + inW * (0.12 + i * 0.22), y, z0 + 0.078, 0.022, 0.022, 0.012, brass);
  }
  const geo = mergeGeometries(P);
  const door = new THREE.Mesh(geo, doorMaterial());
  door.castShadow = true; door.receiveShadow = true;
  mesh.add(door);
  const knob = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc39b63, roughness: 0.4, metalness: 0.7 }));
  knob.position.set(R - post - pw * 0.55, B + H * 0.47, z0 + 0.08);
  mesh.add(knob);
}

/** Tên của vật chứa node: hai cấp đầu của đường dẫn (ví dụ cả căn nhà, hoặc một cái cây). */
export const entKey = (n) => n.path.split('/', 2).join('/');

/** Bản sao lưới của o đã nhân ma trận thế giới; lật chiều tam giác nếu ma trận đảo gương. */
export function bakeGeo(o) {
  const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
  if (o.matrixWorld.determinant() < 0) { const ix = g.index; for (let k = 0; k + 2 < ix.count; k += 3) { const t = ix.getX(k + 1); ix.setX(k + 1, ix.getX(k + 2)); ix.setX(k + 2, t); } }
  return g;
}

export class BakedWorld {
  constructor(data) {
    this.d = data;
    this.mats = [];
    this.geos = [];
    this.group = new THREE.Group();
    this.zones = {};
    this.lights = [];
    this.colliders = [];
    this.chars = [];
    this.occTrees = [];
    this.lanterns = [];
    this.haze = [];
    this.parts = new Map(); // vật -> các phần của nó trong lưới gộp
    this.airs = []; // tia nắng, sương lơ lửng
  }

  mat(i) {
    if (i < 0 || i === undefined || i === null) return null;
    if (this.mats[i] !== undefined) return this.mats[i];
    const d = this.d.materials[i];
    let m = null;
    if (d.cls === 'ShaderMaterial') m = shaderMaterial(d);
    else if (d.cls === 'StandardMaterial3D' || d.cls === 'ORMMaterial3D') m = stdMaterial(d);
    if (m && d.render_priority) m.userData.prio = d.render_priority;
    this.mats[i] = m;
    if (m?.userData.lantern) this.lanterns.push(m.userData.lantern);
    // màn hơi nước không chịu sáng trên suối: đêm phải mờ đi, nếu không sẽ trắng loá
    if (m && d.unshaded && !d.blend && String(d.tex).startsWith('gen/')) this.haze.push({ m, a: m.opacity });
    if (m?.userData.dayFx) this.airs.push({ hue: m.uniforms.hue.value, a: m.uniforms.hue.value.w, mist: m.uniforms.mist.value });
    return m;
  }

  geo(i, si) {
    const key = i + ':' + si;
    if (this.geos[key]) return this.geos[key];
    const s = this.d.meshes[i].surfs[si];
    const bin = this.d.bin;
    const g = new THREE.BufferGeometry();
    if (!s.pos) return null;
    g.setAttribute('position', new THREE.BufferAttribute(f32(bin, s.pos), 3));
    if (s.nrm) g.setAttribute('normal', new THREE.BufferAttribute(f32(bin, s.nrm), 3));
    if (s.uv) {
      // UV của Godot gốc ở trên-trái, three (flipY) gốc ở dưới-trái: lật v
      const uv = f32(bin, s.uv).slice();
      for (let k = 1; k < uv.length; k += 2) uv[k] = 1 - uv[k];
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (s.col) g.setAttribute('color', new THREE.BufferAttribute(f32(bin, s.col), 4));
    // Godot coi mặt trước là chiều kim đồng hồ, three là ngược chiều: đảo thứ tự đỉnh của mỗi tam giác
    let idx;
    if (s.idx) idx = Uint32Array.from(i32(bin, s.idx));
    else { const n = s.pos[1] / 12; idx = new Uint32Array(n); for (let k = 0; k < n; k++) idx[k] = k; }
    if ((s.prim ?? 3) === 3) for (let k = 0; k + 2 < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!s.nrm) g.computeVertexNormals();
    g.userData.prim = s.prim ?? 3;
    this.geos[key] = g;
    return g;
  }

  /** Các lưới của một nút, đã đặt theo toạ độ thế giới. */
  worldGeos(n) {
    const matrixWorld = xfMatrix(n.xf);
    return this.d.meshes[n.mesh].surfs.map((_, si) => bakeGeo({ geometry: this.geo(n.mesh, si), matrixWorld }));
  }

  /** Lưới lòng suối trong làng (đất khoét xuống dưới làn nước). */
  creekBed() {
    const n = this.d.nodes.find((q) => q.t === 'mesh' && [q.mo, ...(q.so || []), ...this.d.meshes[q.mesh].surfs.map((s) => s.mat)].some((i) => this.d.materials[i]?.params?.channel === true));
    return n ? this.worldGeos(n)[0] : null;
  }

  zoneGroup(z) {
    if (!this.zones[z]) { const g = new THREE.Group(); g.name = z || 'land'; this.zones[z] = g; this.group.add(g); }
    return this.zones[z];
  }

  /** live = true: các nút logic điều khiển (snap.live) do ch1/hydrate.js dựng, ở đây bỏ qua. */
  build({ live = false } = {}) {
    const skipActor = new Set(['side_enemy.gd', 'bokeh_layer.gd', 'perch_birds.gd']);
    // nút cha của nhân vật (NPC): bỏ cả bong bóng thoại / bóng chân đi kèm
    const charParents = new Set();
    if (!live) for (const n of this.d.nodes) if (n.t === 'sprite' && typeof n.tex === 'string' && n.tex.startsWith('anim8/')) charParents.add(n.path.slice(0, n.path.lastIndexOf('/')));
    for (const n of this.d.nodes) {
      if (n.actor && skipActor.has(n.actor)) continue;
      if (n.path.startsWith('Kael3D')) continue;
      if (n.hidden && n.t !== 'col') continue;
      const M = xfMatrix(n.xf);
      if (live && n.live !== undefined) continue;
      if (n.t === 'col') { this.colliders.push({ n, M }); continue; }
      if (!live && n.t === 'sprite' && typeof n.tex === 'string' && n.tex.startsWith('anim8/')) { this.chars.push({ n, M }); continue; }
      if (charParents.has(n.path.slice(0, n.path.lastIndexOf('/')))) continue;
      const zg = this.zoneGroup(n.zone);
      let obj = null;
      if (n.t === 'mesh') obj = this.buildMesh(n);
      else if (n.t === 'multi') obj = this.buildMulti(n);
      else if (n.t === 'sprite') obj = this.buildSprite(n);
      else if (n.t === 'omni') { this.lights.push({ n, pos: new THREE.Vector3().setFromMatrixPosition(M) }); continue; }
      if (!obj) continue;
      if (n.t !== 'multi') { obj.matrixAutoUpdate = false; obj.matrix.copy(M); }
      obj.name = n.name;
      obj.userData.node = n;
      if (n.hidden) obj.userData.bakeHidden = true;
      if (n.groups?.includes('occluder_tree')) this.occTrees.push(obj);
      zg.add(obj);
    }
    if (live) { for (const g of Object.values(this.zones)) this.batch(g); this.indexParts(); }
    return this;
  }

  /**
   * Gộp vật tĩnh để đỡ lệnh vẽ (làng có hơn 2000 khối rời): cùng vật liệu trong một ô 24 m thì ghép lưới,
   * cây cỏ cùng ảnh thì vẽ bằng InstancedMesh. Mặt đất giữ rời vì rừng cần nhuộm màu riêng.
   */
  batch(zone) {
    zone.updateMatrixWorld(true);
    const groups = new Map(), drop = new Set();
    for (const top of zone.children) {
      if (top.name === 'ground' || top.userData.billboard || top.userData.node?.t === 'multi') continue;
      top.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.material.transparent || o.material.isShaderMaterial) return;
        const e = o.matrixWorld.elements, n = top.userData.node, spr = n.t === 'sprite', cell = `${Math.floor(e[12] / 24)},${Math.floor(e[14] / 24)}`;
        const key = spr ? `s|${this.spriteKey(n)}|${cell}` : `m|${o.material.uuid}|${o.castShadow}|${o.renderOrder}|${Object.keys(o.geometry.attributes).sort()}|${cell}`;
        if (!groups.has(key)) groups.set(key, { spr, list: [] });
        o.userData.ent = entKey(n);
        groups.get(key).list.push(o);
        drop.add(top);
      });
    }
    for (const { spr, list } of groups.values()) {
      const a = list[0];
      let m;
      if (spr) {
        m = new THREE.InstancedMesh(a.geometry, a.material, list.length);
        list.forEach((o, i) => { m.setMatrixAt(i, o.matrixWorld); this.part(o, { im: m, i }); });
        m.customDepthMaterial = a.customDepthMaterial;
        m.userData.node = a.userData.node;
      } else {
        const geos = list.map(bakeGeo);
        m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], a.material);
        let at = 0;
        list.forEach((o, i) => { const c = geos[i].attributes.position.count; this.part(o, { m, at, c }); at += c; });
      }
      m.castShadow = a.castShadow;
      m.receiveShadow = a.receiveShadow;
      m.renderOrder = a.renderOrder;
      m.name = 'batch';
      m.matrixAutoUpdate = false;
      zone.add(m);
    }
    for (const o of drop) zone.remove(o);
  }
  /** Ghi lại phần của từng vật trong lưới gộp, để chế độ xây dựng xoá / dời được đồ có sẵn (map/prefabs.js). */
  part(o, ref) {
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    ref.box = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const list = this.parts.get(o.userData.ent);
    if (list) list.push(ref); else this.parts.set(o.userData.ent, [ref]);
  }
  indexParts() {
    for (const zone of Object.values(this.zones)) for (const top of zone.children) {
      if (!top.userData.node || top.name === 'batch') continue;
      zone.updateMatrixWorld(true);
      const n = top.userData.node, box = new THREE.Box3().setFromObject(top), key = entKey(n), ref = { obj: top, box };
      const list = this.parts.get(key);
      if (list) list.push(ref); else this.parts.set(key, [ref]);
    }
  }
  spriteKey(n) { return JSON.stringify([n.tex, n.mod, n.mo >= 0 ? this.d.materials[n.mo].params ?? n.mo : -1, n.hf, n.vf, n.fr, n.rgn, n.px, n.off, n.flip, n.flipv, n.centered, n.shaded, n.alpha, n.ds, n.shadow, n.prio, n.nodepth]); }

  /** Kiểu sơn cửa chớp (0 xanh rêu, 1 nâu đỏ, 2 xanh xám) của nhà chứa node n: đọc từ khung cửa sổ cùng nhà. */
  doorStyle(n) {
    const parent = n.path.slice(0, n.path.lastIndexOf('/'));
    const cas = this.d.nodes.find((o) => o.name.startsWith('Casement') && o.path.startsWith(parent + '/Casement'));
    const g = cas && this.geo(cas.mesh, 0);
    const col = g?.attributes.color;
    if (!col) return 0;
    let best = 0, bestD = 1e9;
    DOOR_PAINT.forEach((hex, k) => {
      const c = new THREE.Color('#' + hex);
      for (let i = 0; i < col.count; i++) {
        const d = Math.abs(col.getX(i) - c.r) + Math.abs(col.getY(i) - c.g) + Math.abs(col.getZ(i) - c.b);
        if (d < bestD) { bestD = d; best = k; }
      }
    });
    return best;
  }

  /** Mép trên (nẹp gỗ) của cửa sổ tầng trệt cùng nhà, theo toạ độ y cục bộ của node n. */
  windowTop(n) {
    const parent = n.path.slice(0, n.path.lastIndexOf('/'));
    const tops = this.d.nodes.filter((o) => o.path.startsWith(parent + '/Casement') && o.name.startsWith('Casement'))
      .map((o) => CASEMENT_TOP * o.xf[4] + o.xf[10]);
    return tops.length ? (Math.min(...tops) - n.xf[10]) / n.xf[4] : -Infinity;
  }

  buildMesh(n) {
    const md = this.d.meshes[n.mesh];
    if (!md) return null;
    const mo = this.d.materials[n.mo >= 0 ? n.mo : md.surfs[0]?.mat];
    if (mo && !mo.tex && /^(Box|Cylinder)Mesh$/.test(md.cls)) {
      const g = this.geo(n.mesh, 0);
      if (!g.boundingBox) g.computeBoundingBox();
      const bone = boneMesh(n, mo, g.boundingBox);
      if (bone) return bone;
    }
    const grp = new THREE.Group();
    md.surfs.forEach((s, si) => {
      const g = this.geo(n.mesh, si);
      if (!g) return;
      const m = this.mat(n.so?.[si] >= 0 ? n.so[si] : n.mo >= 0 ? n.mo : s.mat) || new THREE.MeshLambertMaterial({ color: 0xcccccc });
      if (g.userData.prim === 1 || g.userData.prim === 2) return;
      // Godot coi COLOR mặc định là trắng khi lưới không có màu đỉnh
      if (m.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4));
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = n.shadow !== 0 && !m.transparent && !(m instanceof THREE.ShaderMaterial);
      mesh.receiveShadow = true;
      if (m.userData.prio) mesh.renderOrder = m.userData.prio;
      if (m.userData.dayFx) mesh.userData.dayFx = true;
      if (this.d.materials[n.so?.[si] >= 0 ? n.so[si] : n.mo]?.tex === 'hd2d/wall_octo_front.png') addDoorRelief(mesh, g, this.doorStyle(n), this.windowTop(n));
      grp.add(mesh);
    });
    return grp.children.length === 1 ? (() => { const c = grp.children[0]; grp.remove(c); return c; })() : grp;
  }

  buildMulti(n) {
    const md = this.d.meshes[n.mesh];
    const xs = f32(this.d.bin, n.xs);
    const count = xs.length / 12;
    const grp = new THREE.Group();
    grp.matrixAutoUpdate = false;
    grp.matrix.copy(xfMatrix(n.xf));
    md.surfs.forEach((s, si) => {
      const g = this.geo(n.mesh, si);
      if (!g) return;
      const m = this.mat(n.mo >= 0 ? n.mo : s.mat) || new THREE.MeshLambertMaterial({ color: 0xcccccc });
      const im = new THREE.InstancedMesh(g, m, count);
      for (let i = 0; i < count; i++) im.setMatrixAt(i, xfMatrix(xs.subarray(i * 12, i * 12 + 12)));
      im.castShadow = n.shadow !== 0;
      im.receiveShadow = true;
      grp.add(im);
    });
    return grp;
  }

  buildSprite(n) {
    let t;
    if (typeof n.tex === 'string') t = texOf(n.tex);
    else if (n.tex?.atlas) t = texOf(n.tex.atlas);
    if (!t || !t.image) return null;
    const W = t.image.width, H = t.image.height;
    let rx = 0, ry = 0, rw = W / n.hf, rh = H / n.vf;
    if (n.rgn) [rx, ry, rw, rh] = n.rgn;
    else if (n.tex?.region) [rx, ry, rw, rh] = n.tex.region;
    else { rx = (n.fr % n.hf) * rw; ry = Math.floor(n.fr / n.hf) * rh; }
    const px = n.px;
    const geo = new THREE.PlaneGeometry(rw * px, rh * px);
    const ox = (n.off?.[0] || 0) * px, oy = (n.off?.[1] || 0) * px;
    geo.translate(ox + (n.centered ? 0 : rw * px / 2), oy + (n.centered ? 0 : rh * px / 2), 0);
    // UV theo vùng khung hình
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      let u = uv.getX(i), v = uv.getY(i);
      if (n.flip) u = 1 - u;
      if (n.flipv) v = 1 - v;
      uv.setXY(i, (rx + u * rw) / W, 1 - (ry + (1 - v) * rh) / H);
    }
    const mod = n.mod || [1, 1, 1, 1];
    let m;
    const od = n.mo >= 0 ? this.d.materials[n.mo] : null;
    if (od && od.shader === 'sway_sprite.gdshader') m = this.swayMat(od, mod);
    else if (od && od.shader === 'flame_sprite.gdshader') m = this.mat(n.mo);
    else {
      const opts = {
        map: t, color: new THREE.Color(mod[0], mod[1], mod[2]), side: n.ds === false ? THREE.FrontSide : THREE.DoubleSide,
        alphaTest: n.alpha === 0 ? 0.01 : 0.5, transparent: n.alpha === 0 || mod[3] < 1 || (n.tr || 0) > 0, opacity: mod[3] * (1 - (n.tr || 0)),
      };
      if (opts.transparent && n.alpha !== 0) opts.depthWrite = true;
      if (n.nodepth) opts.depthTest = false;
      m = n.shaded ? new THREE.MeshLambertMaterial(opts) : new THREE.MeshBasicMaterial(opts);
      if (n.shaded && !opts.transparent) seeThrough(m);
    }
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = n.shadow !== 0 && n.shaded;
    if (mesh.castShadow) mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    mesh.receiveShadow = !!n.shaded;
    if (n.prio) mesh.renderOrder = n.prio;
    if (n.bb) mesh.userData.billboard = n.bb;
    return mesh;
  }

  swayMat(d, mod) {
    const p = d.params || {};
    const tx = texOf(p.tex);
    const ts = p.tex_size || [tx?.image?.width || 128, tx?.image?.height || 256];
    const u = {
      stex: { value: tx }, sway: { value: P(p, 'sway', 0) }, speed: { value: P(p, 'speed', 1.45) }, leaf_px: { value: P(p, 'leaf_px', 0) },
      trunk_y: { value: P(p, 'trunk_y', 0.7) }, ripple: { value: P(p, 'ripple', 0) }, tex_size: { value: new THREE.Vector2(ts[0], ts[1]) },
      modc: { value: new THREE.Vector3(mod[0], mod[1], mod[2]) },
    };
    const m = customLambert(u, /* glsl */`
      vec2 uv = vUv0;
      float vph = vPhase;
      if (leaf_px > 0.0) {
        float row = floor(uv.y * tex_size.y);
        float canopy = smoothstep(0.0, 1.0, clamp((trunk_y - uv.y) / 0.28, 0.0, 1.0));
        float w = sin(uTime * speed + vph) * 0.7 + sin(uTime * speed * 2.1 + vph * 1.3 + row * 0.05) * 0.3;
        float flutter = sin(uTime * speed * 1.7 + row * 0.9 + vph * 3.0) * ripple;
        uv.x -= floor((w * leaf_px + flutter) * canopy + 0.5) / tex_size.x;
      }
      vec4 c = texture2D(stex, vec2(uv.x, 1.0 - uv.y));
      if (c.a < 0.5) discard;
      diffuseColor = vec4(c.rgb * modc, 1.0);`, {
      side: THREE.DoubleSide,
      vertex: /* glsl */`
        #ifdef USE_INSTANCING
          vec3 wpA = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 wpA = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        vPhase = wpA.x * 0.37 + wpA.z * 0.23;
        if (sway > 0.0) {
          float hgt = max(transformed.y, 0.0);
          float breeze = uTime * speed * 1.7 - vPhase;
          float gust = 0.80 + 0.20 * sin(uTime * 0.88 - vPhase * 0.6);
          float w = gust * (0.82 * sin(breeze) + 0.18 * sin(breeze * 2.35 + wpA.z));
          transformed.x += w * sway * hgt * uv.y;
        }`,
    });
    const ob = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      ob(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPhase;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPhase;');
    };
    // three chép map/alphaTest của vật liệu sang lượt vẽ bóng: thiếu thì bóng cây thành cả tấm chữ nhật
    m.map = tx;
    m.alphaTest = 0.5;
    m.userData.mod = u.modc;
    m.userData.map = u.stex;
    m.customProgramCacheKey = () => 'sway';
    return seeThrough(m);
  }
}

export { BASE };
