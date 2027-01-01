// Gió biển: đổi hướng từ từ, mạnh yếu theo thời tiết (map/weather.js). Tàu nào cũng chịu, xuôi gió chạy nhanh hơn, ngược gió chậm hơn.
import * as THREE from 'three';
import { wrap } from './vessel.js';

const N = 34, BOX = 130, rand = (a, b) => a + Math.random() * (b - a);
/** Gió thổi về hướng nào (toạ độ biển, tính như mũi tàu), giữ nguyên qua các chuyến. */
const now = { a: rand(0, 6.28), to: null, left: 0 };

export class Wind {
  constructor(scene, weather) {
    this.weather = weather; this.force = this.want;
    now.to ??= now.a;
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 14, 1)), seed = new Float32Array(N * 4).map(() => Math.random());
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = N;
    this.u = { t: { value: 0 }, amt: { value: 0 }, mid: { value: new THREE.Vector2() }, off: { value: new THREE.Vector2() }, dir: { value: new THREE.Vector2(1, 0) } };
    // vệt gió mảnh lướt trên mặt nước quanh tàu
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: /* glsl */`attribute vec4 seed; uniform float t; uniform vec2 mid, off, dir; varying float vU, vA;
        void main(){
          vec2 b = mod(seed.xy * ${BOX}.0 + off * (0.8 + seed.w * 0.4) - mid, ${BOX}.0) - ${BOX / 2}.0;
          float len = 9.0 + seed.w * 10.0, u = position.x * len, q = position.y * 0.3 * (1.0 - abs(position.x) * 1.4) + sin(u * 0.32 + t * 1.4 + seed.z * 6.28) * 0.5;
          vec2 p = mid + b + dir * u + vec2(-dir.y, dir.x) * q;
          vU = position.x + 0.5; vA = sin(3.1416 * fract(t * 0.17 + seed.z)) * (1.0 - smoothstep(0.7, 1.0, length(b) / ${BOX / 2}.0));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, 2.4, p.y, 1.0);
        }`,
      fragmentShader: 'uniform float amt; varying float vU, vA; void main(){ gl_FragColor = vec4(0.94, 0.99, 1.0, smoothstep(0.0, 0.7, vU) * (1.0 - smoothstep(0.9, 1.0, vU)) * vA * amt); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  }
  get a() { return now.a; }
  /** Phần tốc độ gió thêm vào hay bớt đi: trời quang 0.15, mây 0.2, mưa 0.24, bão 0.35. */
  get want() { const w = this.weather.wind; return w < 1.6 ? 0.15 + (w - 0.6) * 0.09 : Math.min(0.35, 0.24 + (w - 1.6) * 0.042); }
  /** Hệ số tốc độ của tàu đang hướng mũi về h. */
  on(h) { return 1 + this.force * Math.cos(now.a - h); }
  update(dt, mid, show) {
    if ((now.left -= dt) < 0) { now.left = rand(70, 150); now.to = wrap(now.a + rand(0.6, 1.9) * (Math.random() < 0.5 ? -1 : 1)); }
    const d = wrap(now.to - now.a); now.a = wrap(now.a + Math.max(-0.07 * dt, Math.min(0.07 * dt, d)));
    this.force += (this.want - this.force) * Math.min(1, dt * 0.5);
    const { u } = this, v = 7 + this.force * 40;
    u.t.value += dt; u.dir.value.set(Math.cos(now.a), Math.sin(now.a)); u.off.value.addScaledVector(u.dir.value, v * dt); u.mid.value.set(mid.x, mid.z);
    u.amt.value = show * (0.22 + this.force);
  }
  /** Cho kịch bản chạy thử. */
  set(a) { now.a = now.to = a; now.left = 1e3; }
}
