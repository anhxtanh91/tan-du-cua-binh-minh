// Mặt biển của hải chiến: lam sẫm lấp lánh ngoài khơi, ngọc lam quanh đảo, bọt trắng ở mép bờ; vệt nước sau đuôi tàu.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { SEA } from '../map/sea.js';
import { shared } from '../materials.js';
import { HALF_MAP, MID } from './islands.js';

let wave;
/** Ô sóng 256 px lặp liền mép, tính một lần. r: độ cao, gb: độ dốc theo x, z, a: mạng lưới sáng (nắng dưới đáy, ren bọt). */
export function waveTex() {
  if (wave) return wave;
  const N = 256, H = new Float32Array(N * N), X = new Float32Array(N * N), Z = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // nhiều sóng sin chạy quanh một hướng gió; tần số nguyên nên hai mép khớp nhau
  const sin = Float32Array.from({ length: N }, (_, i) => Math.sin((i / N) * 2 * Math.PI)), cos = Float32Array.from(sin, (_, i) => sin[(i + N / 4) % N]);
  for (let n = 0; n < 54; n++) {
    const f = 2 + 19 * rnd() ** 1.6, t = 1.5 + (rnd() - 0.5) * 1.5, kx = Math.round(Math.cos(t) * f), kz = Math.round(Math.sin(t) * f) || 1, a = 1 / Math.hypot(kx, kz) ** 1.15, ph = (rnd() * N) | 0;
    for (let z = 0, i = 0; z < N; z++) for (let x = 0; x < N; x++, i++) { const q = (((kx * x + kz * z + ph) % N) + N) % N; H[i] += a * sin[q]; X[i] += a * kx * cos[q]; Z[i] += a * kz * cos[q]; }
  }
  const sd = (m) => Math.sqrt(m.reduce((q, v) => q + v * v, 0) / m.length), sh = sd(H), ss = (sd(X) + sd(Z)) / 2;
  // mạng lưới: khoảng cách tới điểm gần nhất và gần nhì của các ô
  const G = 9, pts = Array.from({ length: G * G }, () => [rnd(), rnd()]), byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let z = 0, i = 0; z < N; z++) for (let x = 0; x < N; x++, i++) {
    const u = (x / N) * G + 0.28 * H[i] / sh, v = (z / N) * G + 0.28 * X[i] / ss, cu = Math.floor(u), cv = Math.floor(v); let a = 9, b = 9;
    for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) { const q = pts[((cv + m + G) % G) * G + ((cu + n + G) % G)], e = Math.hypot(cu + n + q[0] - u, cv + m + q[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    d.set([byte(0.5 + H[i] / sh / 6), byte(0.5 + X[i] / ss / 6), byte(0.5 + Z[i] / ss / 6), byte(1 - Math.min(1, (b - a) * 1.5))], i * 4);
  }
  wave = new THREE.DataTexture(d, N, N);
  wave.wrapS = wave.wrapT = THREE.RepeatWrapping; wave.magFilter = THREE.LinearFilter; wave.minFilter = THREE.LinearMipmapLinearFilter; wave.generateMipmaps = true; wave.anisotropy = 4; wave.needsUpdate = true;
  return wave;
}

/** Nằm đè lên mặt biển sẵn có của bản đồ (map/sea.js): sát đất liền thì trong suốt để lộ sóng vỗ của bản đồ, ra xa đậm dần. uShow 0..1: hiện dần lúc nhổ neo. */
export function buildWater(scene, field) {
  const show = { value: 0 }, m = customLambert({ tShore: { value: field }, tWave: { value: waveTex() }, uShow: show }, /* glsl */`
    vec2 p = vec2(-vWpos.x, vWpos.z), uvS = (p - vec2(${MID.x.toFixed(1)}, ${MID.z.toFixed(1)})) / ${(HALF_MAP * 2).toFixed(1)} + 0.5;
    vec2 two = texture2D(tShore, uvS).rg * 63.75 - 8.0;
    float veil = smoothstep(7.0, 24.0, two.y) * uShow;
    if (veil < 0.004) discard;
    // bốn lớp sóng cùng một hướng gió, lệch nhau chút ít nên không thấy lặp
    vec4 A = texture2D(tWave, p / 71.0 + uTime * vec2(0.003, 0.009)), B = texture2D(tWave, mat2(0.95, 0.31, -0.31, 0.95) * p / 31.0 + uTime * vec2(-0.006, 0.019)), C = texture2D(tWave, mat2(0.92, -0.39, 0.39, 0.92) * p / 13.0 + uTime * vec2(0.012, 0.036)), D = texture2D(tWave, mat2(0.98, 0.17, -0.17, 0.98) * p / 5.7 + uTime * vec2(-0.02, 0.07));
    vec2 sl = (A.gb - 0.5) * 0.14 + (B.gb - 0.5) * 0.24 + (C.gb - 0.5) * 0.44 + (D.gb - 0.5) * 0.36;
    float h = A.r * 0.45 + B.r * 0.35 + C.r * 0.2, big = vnoise(p * 0.014 + uTime * 0.006), mid = vnoise(p * 0.043 - uTime * 0.012);
    vec3 V = normalize(cameraPosition - vWpos), n = normalize(vec3(-sl.x, 1.0, -sl.y)); V.x = -V.x;
    // màu thân nước: chàm sâu ngoài khơi, ngọc lam rộng và mượt quanh đảo
    float q = two.x + (mid - 0.5) * 17.0 + (vnoise(p * 0.12) - 0.5) * 6.0, shoal = 1.0 - smoothstep(9.0, 36.0, q);
    vec3 deep = mix(vec3(0.0075, 0.026, 0.056), vec3(0.0085, 0.046, 0.082), big), teal = mix(vec3(0.007, 0.115, 0.13), vec3(0.012, 0.19, 0.185), mid);
    vec3 c = mix(deep, teal, shoal * shoal * (3.0 - 2.0 * shoal));
    c = mix(c, vec3(0.05, 0.33, 0.29), (1.0 - smoothstep(0.0, 9.0, q)) * 0.75);
    c *= 1.0 - 0.3 * smoothstep(0.5, 0.75, vnoise(p * 0.1 + 5.0) * 0.7 + vnoise(p * 0.33) * 0.3) * shoal * smoothstep(1.0, 7.0, two.x);
    // lưng sóng, chân sóng; sườn sóng nghiêng thì soi trời
    c *= 0.72 + 0.56 * smoothstep(0.3, 0.7, h);
    float tilt = 1.0 - max(dot(n, V), 0.0);
    c += vec3(0.16, 0.3, 0.38) * tilt * tilt * tilt * 1.5;
    // nắng dệt lưới mảnh dưới đáy nông
    float net = min(texture2D(tWave, p / 17.0 + sl * 0.12 + uTime * 0.008).a, texture2D(tWave, vec2(p.y, -p.x) / 13.0 + sl * 0.12 - uTime * 0.01).a);
    c += vec3(0.03, 0.12, 0.105) * smoothstep(0.52, 0.95, net) * shoal * smoothstep(0.5, 5.0, two.x);
    // nắng phản chiếu thật theo pháp tuyến: một vạt loang loáng ở góc trên bên trái, càng xa vạt càng thưa
    vec3 L = normalize(vec3(-0.36, 0.76, -0.54)), H = normalize(V + L);
    float hit = dot(n, H), haze = smoothstep(0.93, 0.995, hit), gleam = smoothstep(0.9955, 0.9988, hit) * smoothstep(3.0, 16.0, two.x);
    float gust = smoothstep(0.38, 0.74, vnoise(p * 0.05 + vec2(uTime * 0.02, 3.0)) * 0.65 + big * 0.35);
    c += vec3(0.03, 0.055, 0.065) * haze * (0.3 + gust);
    c = mix(c, vec3(0.7, 0.72, 0.68), gleam * (0.1 + 0.85 * gust));
    // ngọn sóng bạc lác đác ngoài khơi
    float cap = smoothstep(0.66, 0.74, B.r * 0.6 + C.r * 0.4) * smoothstep(0.35, 0.75, D.a * 0.5 + C.a * 0.5) * smoothstep(0.52, 0.8, mid);
    c = mix(c, vec3(0.5, 0.58, 0.6), cap * 0.6 * (1.0 - shoal));
    // bọt vỗ bờ đảo: màn sữa mỏng, viền ren trắng thở ra thở vào
    float beat = sin(uTime * 0.8 + mid * 9.0), lace = texture2D(tWave, p / 9.0 + sl * 0.1 + uTime * 0.006).a * 0.5 + D.a * 0.2 + C.r * 0.3;
    float e = two.x - 0.55 * beat, rim = smoothstep(1.3, 0.2, e + (0.55 - lace) * 3.0), band = (1.0 - smoothstep(0.0, 2.2, abs(two.x - 4.6 - beat * 1.2))) * smoothstep(0.42, 0.72, lace);
    c = mix(c, vec3(0.16, 0.44, 0.42), 0.4 * smoothstep(4.0, 0.0, e));
    c = mix(c, vec3(0.64, 0.72, 0.71), clamp(max(rim, band * 0.32), 0.0, 0.95));
    diffuseColor = vec4(c, veil); gSoi = 0.45 * veil; gSoiRough = 1.6;`, { transparent: true });
  m.depthWrite = false; m.defines = { ...m.defines, BEND_SEA: 1 };      // tấm nước chỉ có bốn góc: một góc trúng đồi thì cả mặt biển nghiêng lên ngập tàu
  // cao hơn đỉnh sóng của bản đồ (cao nhất chừng 0.25 m)
  const x0 = MID.x - HALF_MAP, W = 2 * HALF_MAP + 110, mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W + 110).rotateX(-Math.PI / 2).translate(x0 + W / 2, 0.28, MID.z), m);
  mesh.receiveShadow = true; mesh.renderOrder = -0.5;
  scene.add(mesh);
  return { mesh, show };
}

const N = 64;
const wakeMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, tWave: { value: waveTex() } },
  vertexShader: 'attribute vec3 foam; varying vec3 vF; varying vec2 vP; void main(){ vF = foam; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // hai mép sóng rẽ và luồng nước trắng sau đuôi, tan dần thành ren bọt; nước lẫn bọt khí ngả xanh ngọc
  fragmentShader: /* glsl */`uniform float uTime; uniform sampler2D tWave; varying vec3 vF; varying vec2 vP;
    void main(){
      float x = abs(vF.x), old = 1.0 - vF.y;
      vec2 flow = vec2(texture2D(tWave, vP / 17.0 + uTime * 0.004).r - 0.5, texture2D(tWave, vP.yx / 15.0).r - 0.5);
      float cloud = texture2D(tWave, vP / 24.0 + flow * 0.12).r * 0.55 + texture2D(tWave, vP.yx / 9.0 + flow * 0.1).r * 0.45;
      float bead = texture2D(tWave, vP / 7.5 + flow * 0.16 + uTime * 0.005).a * 0.55 + texture2D(tWave, vP.yx / 3.3 - flow * 0.2 - uTime * 0.007).a * 0.45;
      float speck = texture2D(tWave, vP / 2.6 + flow * 0.3).r * 0.5 + texture2D(tWave, vP.yx / 1.7 - flow * 0.3).r * 0.5;
      float grain = smoothstep(0.2, 0.8, cloud) * 0.5 + bead * 0.3 + smoothstep(0.25, 0.75, speck) * 0.42;
      // dày ở sát đuôi và mép ngoài, tan dần thành đám bọt lơ thơ
      float rim = smoothstep(0.55, 0.88, x), dense = vF.z * (0.1 + 0.9 * old) * (0.55 + 0.4 * rim) * smoothstep(0.0, 0.35, old);
      float soft = 1.0 - smoothstep(0.86, 1.0, x + (cloud - 0.5) * 0.12);
      float foam = smoothstep(1.04 - dense * 0.52, 1.25 - dense * 0.52, grain + 0.1), milk = dense * dense * 0.38;
      vec3 c = mix(vec3(0.13, 0.29, 0.35), vec3(0.72, 0.8, 0.82), foam);
      gl_FragColor = vec4(c, max(foam * 0.94, milk) * soft);
    }`,
});
/** Vệt nước: dải bọt nở dần theo đường tàu đã đi. */
export class Wake {
  constructor(scene, L, W) {
    this.L = L; this.W = W; this.pts = []; this.t = 0;
    const g = this.geo = new THREE.BufferGeometry(), ix = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.foam = new THREE.BufferAttribute(new Float32Array(N * 6), 3);
    for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('foam', this.foam.setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, Wake.mat ??= wakeMat()); this.mesh.frustumCulled = false; this.mesh.renderOrder = -0.4;
    scene.add(this.mesh);
  }
  /** p: tâm tàu, h: hướng mũi, k: 0..1 sức chạy. */
  update(dt, p, h, k) {
    const c = Math.cos(h), s = Math.sin(h), at = (d) => [p.x + c * d, p.z + s * d], { L, W } = this;
    for (const q of this.pts) q.t += dt;
    if ((this.t -= dt) <= 0) { this.t = 0.13; const [x, z] = at(-L * 0.42); this.pts.unshift({ x, z, c, s, k, t: 0 }); if (this.pts.length > N - 8) this.pts.pop(); }
    let n = 0;
    const row = (x, z, dx, dz, w, age, f) => { for (const e of [-1, 1]) { this.pos.setXYZ(n, x - dz * w * e, 0.33, z + dx * w * e); this.foam.setXYZ(n++, e, age, f); } };
    const f = 0.25 + k * 0.95;
    for (const [d, w] of [[0.56, 0.15], [0.52, W * 0.2], [0.45, W * 0.36], [0.36, W * 0.49 + 0.1], [0.24, W * 0.53 + 0.2 + 0.3 * k]]) row(...at(L * d), c, s, w, 0, f * 0.8); row(...at(-L * 0.1), c, s, W * 0.56 + 0.6 * k, 0, f * 0.85); row(...at(-L * 0.46), c, s, W * 0.52 + 1.1 * k, 0.02, f);
    for (const q of this.pts) row(q.x, q.z, q.c, q.s, W * 0.52 + 1 + 2.6 * (1 - Math.exp(-q.t * 0.55)), Math.min(1, q.t / 6.6), 0.15 + q.k);
    const last = this.pts.at(-1) ?? { x: p.x, z: p.z, c, s };
    while (n < N * 2) row(last.x, last.z, last.c, last.s, 0, 1, 0);
    this.pos.needsUpdate = this.foam.needsUpdate = true;
  }
  free() { this.mesh.removeFromParent(); this.geo.dispose(); }
}

const glass = new Map();
/** Bóng soi dưới nước của một con tàu: chính thân tàu ấy ép phẳng xuống mặt nước về phía máy quay, tối, loang theo sóng. */
export function reflection(body) {
  const g = body.clone();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const b = Array.isArray(o.material) ? o.material[0] : o.material, map = b.map ?? null;
    if (!glass.has(b)) glass.set(b, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, defines: { ...(map && { PIC: 1 }), ...(o.geometry.attributes.color && { TINT: 1 }) },
      uniforms: { uTime: shared.uTime, tWave: { value: waveTex() }, pic: { value: map }, base: { value: b.color ?? new THREE.Color(1, 1, 1) } },
      vertexShader: `uniform float uTime; varying vec2 vT, vP; varying float vH; varying vec3 vC;
        #ifdef TINT
        attribute vec3 color;
        #endif
        void main(){ vT = uv; vC = vec3(1.0);
          #ifdef TINT
          vC = color;
          #endif
          vec4 w = modelMatrix * vec4(position, 1.0); float h = w.y + ${SEA.toFixed(2)}; vH = h; w.z += h * 0.72; w.x += (sin(w.z * 0.9 + uTime * 1.6) * 0.22 + sin(w.z * 2.3 - uTime * 2.1) * 0.1) * smoothstep(0.0, 5.0, h);
          vP = w.xz; w.y = ${(0.32 - SEA).toFixed(2)} - h * 0.0015; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tWave, pic; uniform vec3 base; uniform float uTime; varying vec2 vT, vP; varying float vH; varying vec3 vC;
        void main(){ if (vH < 0.0) discard; vec3 c = base * vC;
          #ifdef PIC
          vec4 t = texture2D(pic, vT); if (t.a < 0.4) discard; c *= t.rgb;
          #endif
          float r = texture2D(tWave, vec2(vP.x / 19.0, vP.y / 7.0) + uTime * vec2(0.004, 0.02)).r;
          if (r < 0.2 + vH * 0.022) discard;
          gl_FragColor = vec4(c * vec3(0.34, 0.46, 0.5) + vec3(0.004, 0.016, 0.026), 0.62 * exp(-vH * 0.075) * smoothstep(0.2, 0.5, r + 0.1)); }`,
    }));
    o.material = glass.get(b); o.castShadow = o.receiveShadow = false; o.renderOrder = -0.45;
  });
  return g;
}
