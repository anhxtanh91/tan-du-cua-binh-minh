// Mặt biển của hải chiến: lam sẫm lấp lánh ngoài khơi, ngọc lam quanh đảo, bọt trắng ở mép bờ; vệt nước sau đuôi tàu.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { shared } from '../materials.js';
import { HALF_MAP, MID } from './islands.js';

/** Nằm đè lên mặt biển sẵn có của bản đồ (map/sea.js): sát đất liền thì trong suốt để lộ sóng vỗ của bản đồ, ra xa đậm dần. uShow 0..1: hiện dần lúc nhổ neo. */
export function buildWater(scene, field) {
  const show = { value: 0 }, m = customLambert({ tShore: { value: field }, uShow: show }, /* glsl */`
    vec2 p = vec2(-vWpos.x, vWpos.z), uvS = (p - vec2(${MID.x.toFixed(1)}, ${MID.z.toFixed(1)})) / ${(HALF_MAP * 2).toFixed(1)} + 0.5;
    vec2 two = texture2D(tShore, uvS).rg * 63.75 - 8.0;
    float q = two.x, veil = smoothstep(9.0, 30.0, two.y) * uShow;
    if (veil < 0.004) discard;
    // sóng: hai lớp gợn trôi ngược nhau, kéo dài theo chiều ngang
    float a = vnoise(vec2(p.x * 0.42 + uTime * 0.32, p.y * 1.15 - uTime * 0.1)), b = vnoise(vec2(p.x * 1.05 - uTime * 0.5, p.y * 2.3 + uTime * 0.22)), big = vnoise(p * 0.045 + uTime * 0.012), mid = vnoise(p * 0.16 - uTime * 0.03);
    float w = a * 0.6 + b * 0.4;
    vec3 deep = mix(vec3(0.006, 0.026, 0.085), vec3(0.012, 0.062, 0.16), big * 0.7 + w * 0.5);
    vec3 teal = mix(vec3(0.004, 0.17, 0.2), vec3(0.02, 0.36, 0.35), w * 0.8 + mid * 0.35), pale = vec3(0.12, 0.62, 0.54);
    float qq = q + (mid - 0.5) * 9.0 + (w - 0.5) * 3.0;
    vec3 c = mix(teal, deep, smoothstep(8.0, 25.0, qq));
    c = mix(pale, c, smoothstep(0.0, 6.5, qq));
    // chân sóng tối, lưng sóng sáng
    c *= 0.74 + 0.5 * smoothstep(0.32, 0.72, w);
    // mạng nắng trong vùng nông
    float net = 1.0 - abs(vnoise(p * 0.55 + vec2(uTime * 0.12, w)) * 2.0 - 1.0); c += vec3(0.05, 0.24, 0.2) * smoothstep(0.86, 0.98, net) * (1.0 - smoothstep(6.0, 20.0, q));
    // nắng vỡ trên mặt nước: đốm trắng dẹt đi thành từng đám
    float spark = vnoise(vec2(p.x * 1.5 + uTime * 0.55, p.y * 4.4 - uTime * 0.3)) * 0.62 + vnoise(vec2(p.x * 3.4 - uTime * 0.7, p.y * 8.0)) * 0.38;
    float herd = smoothstep(0.5, 0.78, vnoise(p * 0.07 + vec2(uTime * 0.02, 3.0)) * 0.65 + vnoise(p * 0.21 + 9.0) * 0.35);
    float glint = smoothstep(0.745 - herd * 0.09, 0.815 - herd * 0.09, spark) * (0.08 + herd * 0.95) * smoothstep(5.0, 16.0, q);
    c = mix(c, vec3(0.42, 0.55, 0.62), clamp(glint, 0.0, 0.85));
    // bọt vỗ bờ: dải trắng thở ra thở vào, một vệt nữa ở ngoài
    float beat = sin(uTime * 0.9 + mid * 9.0), lace = vnoise(p * 1.7 + uTime * 0.2) * 0.6 + vnoise(p * 4.6 - uTime * 0.25) * 0.4;
    float rim = 1.0 - smoothstep(0.5, 1.6, q + (lace - 0.5) * 2.6 - 0.5 * beat), far = (1.0 - smoothstep(0.0, 0.8, abs(q - 3.4 - beat * 0.8 + (lace - 0.5) * 1.6))) * smoothstep(0.42, 0.62, lace);
    c = mix(c, vec3(0.62, 0.72, 0.72), clamp(max(rim, far * 0.75), 0.0, 1.0));
    diffuseColor = vec4(c, veil);`, { transparent: true });
  // cao hơn đỉnh sóng của bản đồ (cao nhất chừng 0.25 m)
  const x0 = MID.x - HALF_MAP, W = 2 * HALF_MAP + 110, mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W + 110).rotateX(-Math.PI / 2).translate(x0 + W / 2, 0.28, MID.z), m);
  mesh.receiveShadow = true; mesh.renderOrder = -0.5;
  scene.add(mesh);
  return { mesh, show };
}

const N = 46;
const wakeMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: shared.uTime },
  vertexShader: 'attribute vec3 foam; varying vec3 vF; varying vec2 vP; void main(){ vF = foam; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`uniform float uTime; varying vec3 vF; varying vec2 vP;
    float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      float across = abs(vF.x), age = vF.y, n = vnoise(vP * 1.5 + uTime * 0.15) * 0.55 + vnoise(vP * 4.2 - uTime * 0.2) * 0.45;
      float edge = smoothstep(0.45, 0.86, across) * (1.0 - smoothstep(0.93, 1.0, across)), core = 1.0 - smoothstep(0.0, 0.75, across);
      float k = (edge * 0.8 + core * 0.62 * (1.0 - age) + 0.1) * vF.z * (1.0 - age * 0.9);
      float a = smoothstep(0.86 - k, 1.12 - k, n) * (0.95 - age * 0.35);
      gl_FragColor = vec4(mix(vec3(0.2, 0.42, 0.46), vec3(0.6, 0.7, 0.72), a), a * 0.9 * smoothstep(0.0, 0.12, 1.0 - age));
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
