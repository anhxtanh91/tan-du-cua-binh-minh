// Quầng sáng đèn trên mặt đường, khói bếp và hơi nước nhà tắm của một thành phố; toạ độ tính theo gốc của parent.
import * as THREE from 'three';
import { BEND, BEND_PARS } from '../engine/bend.js';
import { shared } from '../materials.js';
import { height } from './site.js';

export function townFx(parent, plan, batch) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c), L = plan.lamps, m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }), L.length);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }), L.length);
  const glow = (i) => { const [x, z, y, r, , wall] = L[i], e = r > 12 ? 9 : wall ? 0.001 : 1.5; pools.setMatrixAt(i, m.compose(new THREE.Vector3(x, height(x, z) + 0.05, z), q, new THREE.Vector3(r * 2, 1, r * 1.7))); halo.setMatrixAt(i, m.compose(new THREE.Vector3(x, y - 0.25, z + 0.3), q, new THREE.Vector3(e, e, e))); pools.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true; };
  L.forEach(([, , , , col], i) => { const c = new THREE.Color(col ?? '#ff9c3c'); glow(i); pools.setColorAt(i, c); halo.setColorAt(i, c); });
  pools.frustumCulled = halo.frustumCulled = false; pools.renderOrder = 1; halo.renderOrder = 4;
  // khói: mỗi ống khói một cột cụm khói bay lên, vẽ bằng shader nên không tốn CPU
  const src = [];
  for (const h of plan.houses) { const k = batch.model(h.id); for (const [x, y, z, kind] of k.smoke) if ((h.x * 7.3 + h.z * 3.1) % 1 < (kind ? 9 : 0.5)) src.push([h, x, y, z, kind ?? 0]); }
  const N = 6, geo = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1), at = new Float32Array(src.length * N * 4), ph = new Float32Array(src.length * N * 2);
  src.forEach(([, , , , k], i) => { for (let n = 0; n < N; n++) ph.set([(i * 0.37) % 1, k], (i * N + n) * 2); });
  /** Đặt lại chân các cột khói theo chỗ nhà đang đứng; nhà đã xoá thì khói chìm xuống đất. */
  const puff = () => { src.forEach(([h, x, y, z], i) => { for (let n = 0; n < N; n++) at.set([h.x + x, h.it.off ? -99 : h.it.y + y, h.z + z, n / N], (i * N + n) * 4); }); if (geo.attributes.iAt) geo.attributes.iAt.needsUpdate = true; };
  puff();
  geo.setIndex(pl.index); geo.setAttribute('position', pl.attributes.position); geo.setAttribute('uv', pl.attributes.uv); geo.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); geo.setAttribute('iPh', new THREE.InstancedBufferAttribute(ph, 2)); geo.instanceCount = src.length * N;
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, ...BEND, tone: { value: new THREE.Color() }, map: { value: tex }, view: { value: new THREE.Vector2() }, kael: shared.uPlayerPos },
    vertexShader: BEND_PARS + `attribute vec4 iAt; attribute vec2 iPh; uniform float uTime; uniform vec2 view; uniform vec3 kael; varying vec2 vUv; varying float vA;
      void main() { float t = fract(uTime * 0.13 + iAt.w + iPh.x), big = 1.0 + iPh.y; vec3 p = iAt.xyz + vec3(sin(uTime * 0.5 + iPh.x * 30.0 + t * 3.0) * 0.25 * t + t * 1.1, t * 3.2, 0.0);
        vA = step(max(abs(iAt.x - view.x) - 14.0, abs(iAt.z - view.y)), 60.0) * step((modelMatrix * vec4(iAt.xyz, 1.0)).z, kael.z + 1.0) * smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.42; vUv = uv;
        gl_Position = projectionMatrix * (modelViewMatrix * vec4(p, 1.0) + viewMatrix * vec4(0.0, bend((modelMatrix * vec4(iAt.xyz, 1.0)).xz), 0.0, 0.0) + vec4(position.xy * (0.45 + t * 1.5) * big, 0.0, 0.0)); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'uniform sampler2D map; uniform vec3 tone; varying vec2 vUv; varying float vA; void main() { vec2 q = floor(vUv * 14.0) / 14.0 + 0.035; float a = floor(texture2D(map, q).r * texture2D(map, q).a * 5.0 + 0.5) / 5.0; gl_FragColor = vec4(tone, a * vA); if (gl_FragColor.a < 0.01) discard; }' });
  // tia lửa (embers) bốc lên lấp lánh trên mọi bếp lửa/chậu lửa
  const fires = L.filter((q) => q[4] === '#ff8a3a' || q[4] === '#ff7a2a');
  if (fires.length) {
    const EN = 10, eg = new THREE.InstancedBufferGeometry(), ep = new THREE.PlaneGeometry(0.08, 0.08);
    const ea = new Float32Array(fires.length * EN * 4);
    fires.forEach(([x, z, y], i) => {
      for (let k = 0; k < EN; k++) ea.set([x, y - 0.55, z, k / EN + (i * 0.17) % 1], (i * EN + k) * 4);
    });
    eg.setIndex(ep.index); eg.setAttribute('position', ep.attributes.position); eg.setAttribute('iAt', new THREE.InstancedBufferAttribute(ea, 4));
    eg.instanceCount = fires.length * EN;
    const emMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: shared.uTime, ...BEND },
      vertexShader: BEND_PARS + `attribute vec4 iAt; uniform float uTime; varying float vLife;
        void main() {
          float t = fract(uTime * (0.55 + fract(iAt.w * 7.3) * 0.45) + iAt.w);
          vLife = t;
          float ang = iAt.w * 37.0 + t * 5.0;
          float rad = 0.08 + t * 0.28;
          vec3 p = iAt.xyz + vec3(cos(ang) * rad, t * 1.15, sin(ang) * rad * 0.6);
          gl_Position = projectionMatrix * (modelViewMatrix * vec4(p, 1.0) + viewMatrix * vec4(0.0, bend((modelMatrix * vec4(iAt.xyz, 1.0)).xz), 0.0, 0.0) + vec4(position.xy * (1.1 - t * 0.6), 0.0, 0.0));
        }`,
      fragmentShader: `varying float vLife;
        void main() {
          vec3 col = vLife < 0.35 ? vec3(1.0, 0.94, 0.58) : vLife < 0.72 ? vec3(1.0, 0.56, 0.16) : vec3(0.9, 0.22, 0.06);
          float a = smoothstep(0.0, 0.12, vLife) * (1.0 - vLife);
          gl_FragColor = vec4(col, a);
        }`,
    });
    const embers = new THREE.Mesh(eg, emMat);
    embers.frustumCulled = false; embers.renderOrder = 6;
    parent.add(embers);
  }
  const smoke = new THREE.Mesh(geo, smokeMat); smoke.frustumCulled = false; smoke.renderOrder = 5;
  parent.add(pools, halo, smoke);
  return { pools, halo, smoke, smokeMat, glow, puff };
}
