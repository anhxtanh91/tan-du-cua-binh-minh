// Mặt biển của hải chiến: lam sẫm lấp lánh ngoài khơi, ngọc lam quanh đảo, bọt trắng ở mép bờ; vệt nước sau đuôi tàu.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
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
    const f = 2 + 17 * rnd() ** 1.7, t = 1.25 + (rnd() - 0.5) * 2.1, kx = Math.round(Math.cos(t) * f), kz = Math.round(Math.sin(t) * f) || 1, a = 1 / Math.hypot(kx, kz) ** 1.15, ph = (rnd() * N) | 0;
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
    // ba lớp sóng to, vừa, nhỏ trôi ba hướng
    vec4 A = texture2D(tWave, p / 58.0 + uTime * vec2(0.007, 0.010)), B = texture2D(tWave, vec2(p.x * 0.85 - p.y * 0.53, p.x * 0.53 + p.y * 0.85) / 27.0 + uTime * vec2(-0.012, 0.017)), C = texture2D(tWave, vec2(p.x * 0.9 + p.y * 0.44, p.y * 0.9 - p.x * 0.44) / 11.0 + uTime * vec2(0.03, 0.026));
    float h = A.r * 0.5 + B.r * 0.33 + C.r * 0.17, big = vnoise(p * 0.021 + uTime * 0.01), mid = vnoise(p * 0.09 - uTime * 0.02);
    vec2 sl = (A.gb - 0.5) * 1.1 + (B.gb - 0.5) * 1.0 + (C.gb - 0.5) * 0.8;
    float lit = dot(sl, vec2(-0.34, -0.94)), q = two.x + (mid - 0.5) * 8.0 + (h - 0.5) * 7.0;
    // ngoài khơi: xanh chàm sâu, sườn sóng quay về trời thì xanh hơn, đỉnh sóng trong
    vec3 deep = mix(vec3(0.003, 0.014, 0.046), vec3(0.007, 0.04, 0.105), smoothstep(0.34, 0.66, h) * 0.75 + big * 0.35);
    deep += vec3(0.012, 0.062, 0.115) * smoothstep(-0.02, 0.5, lit) + vec3(0.0, 0.035, 0.045) * smoothstep(0.58, 0.74, h);
    // vùng nông: ngọc lam, đáy có mảng rong sẫm, nắng dệt lưới dưới đáy
    float weed = smoothstep(0.5, 0.72, vnoise(p * 0.13 + 5.0) * 0.7 + vnoise(p * 0.4) * 0.3);
    vec3 teal = mix(vec3(0.004, 0.125, 0.155), vec3(0.012, 0.3, 0.29), smoothstep(0.3, 0.7, h) * 0.7 + mid * 0.3);
    vec3 pale = vec3(0.07, 0.4, 0.35);
    float net = min(texture2D(tWave, p / 26.0 + sl * 0.05 + uTime * 0.008).a, texture2D(tWave, vec2(p.y, -p.x) / 21.0 + sl * 0.05 - uTime * 0.009).a);
    vec3 low = mix(pale, teal, smoothstep(0.0, 9.0, q)) * (1.0 - weed * 0.4 * smoothstep(1.0, 6.0, q));
    low += vec3(0.05, 0.2, 0.17) * smoothstep(0.5, 0.86, net) * (1.0 - smoothstep(6.0, 20.0, q)) * smoothstep(0.0, 5.0, q) + vec3(0.02, 0.1, 0.1) * smoothstep(0.05, 0.5, lit);
    vec3 c = mix(low, deep, smoothstep(9.0, 27.0, q));
    // nắng vỡ: từng mảng loang loáng ở sườn sóng dốc, tụ thành vạt
    float herd = smoothstep(0.42, 0.74, vnoise(p * 0.032 + vec2(uTime * 0.015, 3.0)) * 0.7 + vnoise(p * 0.1 + 9.0) * 0.3);
    float shine = dot((B.gb - 0.5) * 0.75 + (C.gb - 0.5) * 1.5, vec2(-0.34, -0.94)) + (C.r - 0.5) * 0.5 + (A.r - 0.5) * 0.7, open = smoothstep(4.0, 18.0, two.x);
    float glow = smoothstep(0.1, 0.6, shine) * (0.12 + herd * 0.5), glint = smoothstep(0.7 - herd * 0.19, 0.83 - herd * 0.19, shine) * (0.12 + herd * 0.88) * open;
    c += vec3(0.05, 0.13, 0.17) * glow * open;
    c = mix(c, vec3(0.62, 0.68, 0.66), clamp(glint, 0.0, 0.9));
    // bọt vỗ bờ đảo: viền ren trắng thở ra thở vào, một dải mỏng nữa ở ngoài
    float beat = sin(uTime * 0.8 + mid * 9.0), lace = texture2D(tWave, p / 9.0 + sl * 0.06 + uTime * 0.006).a * 0.6 + B.a * 0.4;
    float e = two.x - 0.55 * beat, rim = smoothstep(1.7, 0.3, e + (0.55 - lace) * 2.6), band = (1.0 - smoothstep(0.0, 1.5, abs(two.x - 4.4 - beat * 1.1))) * smoothstep(0.5, 0.8, lace);
    c = mix(c, vec3(0.6, 0.7, 0.69), clamp(max(rim, band * 0.55), 0.0, 0.95));
    diffuseColor = vec4(c, veil);`, { transparent: true });
  // cao hơn đỉnh sóng của bản đồ (cao nhất chừng 0.25 m)
  const x0 = MID.x - HALF_MAP, W = 2 * HALF_MAP + 110, mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W + 110).rotateX(-Math.PI / 2).translate(x0 + W / 2, 0.28, MID.z), m);
  mesh.receiveShadow = true; mesh.renderOrder = -0.5;
  scene.add(mesh);
  return { mesh, show };
}

const N = 46;
const wakeMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime, tWave: { value: waveTex() } },
  vertexShader: 'attribute vec3 foam; varying vec3 vF; varying vec2 vP; void main(){ vF = foam; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // hai mép sóng rẽ và luồng nước trắng sau đuôi, tan dần thành ren bọt; nước lẫn bọt khí ngả xanh ngọc
  fragmentShader: /* glsl */`uniform float uTime; uniform sampler2D tWave; varying vec3 vF; varying vec2 vP;
    void main(){
      float across = abs(vF.x), age = vF.y, old = 1.0 - age;
      vec4 a = texture2D(tWave, vP / 13.0 + uTime * 0.004), b = texture2D(tWave, vec2(vP.y, -vP.x) / 6.1 - uTime * 0.006);
      float lace = a.a * 0.55 + b.a * 0.45 + (a.r - 0.5) * 0.5;
      float x = across + (b.r - 0.5) * 0.22;
      float edge = smoothstep(0.5, 0.84, x) * (1.0 - smoothstep(0.86, 1.0, x)), core = 1.0 - smoothstep(0.05, 0.62, x);
      float k = (edge * 0.85 + core * 0.8 * old) * vF.z * (0.08 + old * 0.92);
      float f = smoothstep(0.98 - k * 0.8, 1.3 - k * 0.8, lace + 0.25), soft = (edge * 0.5 + core * 0.75) * vF.z * old * old;
      vec3 c = mix(vec3(0.03, 0.2, 0.22), vec3(0.62, 0.71, 0.71), f);
      gl_FragColor = vec4(c, max(f * 0.92, soft * 0.5) * smoothstep(0.0, 0.3, old) * (1.0 - smoothstep(0.96, 1.0, across)));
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
    if ((this.t -= dt) <= 0) { this.t = 0.13; const [x, z] = at(-L * 0.42); this.pts.unshift({ x, z, c, s, k, t: 0 }); if (this.pts.length > N - 4) this.pts.pop(); }
    let n = 0;
    const row = (x, z, dx, dz, w, age, f) => { for (const e of [-1, 1]) { this.pos.setXYZ(n, x - dz * w * e, 0.33, z + dx * w * e); this.foam.setXYZ(n++, e, age, f); } };
    const f = 0.25 + k * 0.95;
    row(...at(L * 0.56), c, s, 0.2, 0, f); row(...at(L * 0.3), c, s, W * 0.56 + 0.3, 0, f); row(...at(-L * 0.1), c, s, W * 0.62 + 0.9 * k, 0, f); row(...at(-L * 0.46), c, s, W * 0.52 + 1.1 * k, 0.02, f);
    for (const q of this.pts) row(q.x, q.z, q.c, q.s, W * 0.5 + 0.9 + q.t * 0.85, Math.min(1, q.t / 4.6), 0.15 + q.k);
    const last = this.pts.at(-1) ?? { x: p.x, z: p.z, c, s };
    while (n < N * 2) row(last.x, last.z, last.c, last.s, 0, 1, 0);
    this.pos.needsUpdate = this.foam.needsUpdate = true;
  }
  free() { this.mesh.removeFromParent(); this.geo.dispose(); }
}
