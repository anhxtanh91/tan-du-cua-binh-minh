// Không khí của Sylvalen: ban ngày lá vàng rơi chậm, ban đêm đom đóm xanh lập loè. Hạt lặp theo ô 44 m quanh điểm nhìn, vẽ bằng shader.
import * as THREE from 'three';
import { BEND, BEND_PARS } from '../engine/bend.js';
import { shared } from '../materials.js';

const N = 420, BOX = 44;
export function air(scene) {
  const seed = new Float32Array(N * 4), g = new THREE.BufferGeometry();
  for (let i = 0; i < seed.length; i++) seed[i] = (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
  for (let i = 0; i < seed.length; i++) seed[i] = Math.abs(seed[i]);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const U = { ...BEND, uTime: shared.uTime, at: { value: new THREE.Vector2() }, dark: { value: 0 }, px: { value: 1 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: BEND_PARS + `attribute vec4 seed; uniform float uTime, dark, px; uniform vec2 at; varying vec4 vC; varying float vN;
      void main() { float fly = step(0.35, seed.w), t = uTime; vec3 p;
        vec2 drift = fly > 0.5 ? vec2(sin(t * 0.5 + seed.x * 40.0), cos(t * 0.4 + seed.y * 40.0)) * 1.4 : vec2(t * 0.45 + sin(t * 0.9 + seed.x * 30.0) * 0.6, t * 0.12);
        p.xz = at + mod(seed.xy * ${BOX}.0 + drift - at, ${BOX}.0) - ${BOX / 2}.0;
        p.y = fly > 0.5 ? 0.5 + seed.z * 3.6 + sin(t * 0.8 + seed.z * 50.0) * 0.4 : mod(seed.z * 7.0 - t * (0.35 + seed.x * 0.3), 7.0);
        float blink = smoothstep(-0.2, 0.9, sin(t * (1.0 + seed.x) + seed.y * 60.0));
        vN = fly; vC = fly > 0.5 ? vec4(mix(vec3(0.1, 0.62, 0.36), vec3(0.6, 0.62, 0.12), step(0.8, seed.x)), blink * dark) : vec4(mix(vec3(0.32, 0.2, 0.03), vec3(0.12, 0.2, 0.04), seed.x) * mix(1.0, 0.22, dark), 0.95);
        p.y += bend(p.xz); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = px * (fly > 0.5 ? 0.26 : 0.13) * projectionMatrix[1][1] / -v.z; if (vC.a < 0.02 || -v.z < 3.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec4 vC; varying float vN; void main() { vec2 q = floor(gl_PointCoord * 8.0) / 8.0 - 0.4375; float d = length(q); float a = vN > 0.5 ? (d < 0.13 ? 1.0 : 0.32 * smoothstep(0.46, 0.13, d)) : step(abs(q.x + q.y * 0.5), 0.24) * step(abs(q.y), 0.4); if (a * vC.a < 0.02) discard; gl_FragColor = vec4(vC.rgb * (vN > 0.5 ? 1.5 : 1.0), a * vC.a); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
  p.onBeforeRender = (r) => { const t = r.getRenderTarget(); U.px.value = (t ? t.height : r.domElement.height) / 2; };
  return (look, dark) => { U.at.value.set(look.x, look.z - 6); U.dark.value = dark; };
}
