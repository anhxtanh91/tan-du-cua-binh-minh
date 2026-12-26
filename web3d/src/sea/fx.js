// Hiệu ứng hải chiến: cụm khói tròn tô viền, đạn đại bác, cột nước, mảnh ván, chim hải âu, hàng trôi.
import * as THREE from 'three';
import { Props } from '../map/props.js';

const PI = Math.PI;
const draw = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** Cụm khói vẽ tay: nhiều búp tròn, viền sẫm, sáng ở trên. */
const puffTex = (body, hi, line, seed) => draw(128, 128, (c) => {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const b = [[64, 66, 30]]; for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; b.push([64 + Math.cos(a) * (28 + r() * 8), 66 + Math.sin(a) * (26 + r() * 8), 15 + r() * 9]); }
  const all = (col, g) => { c.fillStyle = col; for (const [x, y, q] of b) { c.beginPath(); c.arc(x, y, Math.max(1, q + g), 0, 7); c.fill(); } };
  all(line, 3); all(body, 0);
  for (const [x, y, q] of b) { c.strokeStyle = line; c.globalAlpha = 0.4; c.lineWidth = 2; c.beginPath(); c.arc(x, y, q - 1, 0.3, 2.4); c.stroke(); c.globalAlpha = 1; c.fillStyle = hi; c.beginPath(); c.arc(x - q * 0.2, y - q * 0.3, q * 0.55, 0, 7); c.fill(); }
});
let art;
const arts = () => art ??= {
  pink: puffTex('#e9988c', '#fbd0bd', '#9c3a34', 7), mint: puffTex('#b9dcb0', '#e6f5d2', '#5d8a62', 11), white: puffTex('#d9dcd8', '#fbfbf4', '#8b9296', 19), dark: puffTex('#4a4448', '#6e666a', '#262226', 23),
  fire: puffTex('#f59a2e', '#ffe98a', '#a8361c', 31),
  star: draw(96, 96, (c) => { c.translate(48, 48); for (const [col, R, r] of [['#ffb03a', 46, 20], ['#fff4b8', 32, 14]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2, q = i % 2 ? r : R * (0.75 + 0.25 * Math.cos(i * 2.3)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); } }),
  drop: draw(64, 96, (c) => { for (const [col, k] of [['#bfe6ea', 1], ['#f4ffff', 0.6]]) { c.fillStyle = col; for (let i = -3; i <= 3; i++) { const h = (88 - Math.abs(i) * 17) * k; c.beginPath(); c.ellipse(32 + i * 7.5, 94 - h / 2, 4.5 * k + 1.5, h / 2, i * 0.09, 0, 7); c.fill(); } } }),
  // vòng nước loang: nét đứt, dày mỏng khác nhau, hai mép mềm
  ring: draw(256, 256, (c) => { c.lineCap = 'round'; for (const [r, w, a, n] of [[106, 20, 0.12, 1], [106, 9, 0.55, 9], [104, 4, 0.95, 13], [80, 5, 0.3, 7]]) for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2 + r; c.strokeStyle = `rgba(236,252,250,${a * (0.55 + 0.45 * Math.sin(i * 4.7))})`; c.lineWidth = w * (0.7 + 0.3 * Math.sin(i * 2.9)); c.beginPath(); c.arc(128, 128, r + Math.sin(i * 3.1) * 2, t, t + (PI * 2 / n) * (n > 1 ? 0.72 : 1)); c.stroke(); } }),
  // vòng báo đạn cối: hai vành và bốn vạch ngắm
  mark: draw(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 20, 128, 128, 112); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,.45)'); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.arc(128, 128, 92, 0, 7); c.stroke(); c.setLineDash([]); c.lineWidth = 7; for (let i = 0; i < 4; i++) { const x = Math.cos(i * PI / 2), y = Math.sin(i * PI / 2); c.beginPath(); c.moveTo(128 + x * 74, 128 + y * 74); c.lineTo(128 + x * 122, 128 + y * 122); c.stroke(); } }),
  glow: draw(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }),
};

const TRAIL = 26, TAIL = 0.42;
const trailGeo = () => { const g = new THREE.BufferGeometry(), n = TRAIL * 2, ix = [], e = new Float32Array(n); for (let i = 0; i < n; i++) e[i] = i % 2 ? 1 : -1; for (let i = 0; i < TRAIL - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); for (const [k, m] of [['position', 3], ['dir', 3], ['age', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m), m).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('side', new THREE.BufferAttribute(e, 1)); g.setIndex(ix); return g; };
/** Vệt đạn: dải thon luôn quay mặt về máy quay, đầu rực lửa, đuôi hoá khói mỏng. */
const trailMat = (foe) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { hot: { value: new THREE.Color(...(foe ? [2.2, 0.32, 0.1] : [2, 1.15, 0.38])) }, wide: { value: foe ? 0.5 : 0.46 } },
  vertexShader: 'attribute vec3 dir; attribute float age, side; uniform float wide; varying vec2 vT; void main(){ vT = vec2(age, side); vec4 v = modelViewMatrix * vec4(position, 1.0); vec3 d = normalize((modelViewMatrix * vec4(dir, 0.0)).xyz + 1e-5), n = normalize(cross(d, normalize(v.xyz))); v.xyz += n * side * wide * (age < 0.12 ? 0.55 + age * 3.75 : 1.0 - (age - 0.12) * 0.55); gl_Position = projectionMatrix * v; }',
  fragmentShader: 'uniform vec3 hot; varying vec2 vT; void main(){ float a = vT.x, x = abs(vT.y), core = 1.0 - smoothstep(0.0, 0.55, x), fire = 1.0 - smoothstep(0.0, 0.5, a); vec3 c = mix(vec3(0.55, 0.6, 0.62), mix(hot, vec3(2.4, 2.1, 1.5), core * fire), fire); gl_FragColor = vec4(c, (1.0 - smoothstep(0.35, 1.0, x)) * (1.0 - a) * (0.35 + 0.65 * fire)); }',
});

export class Fx {
  constructor(scene) {
    this.scene = scene; this.live = []; this.pool = []; this.flat = []; this.trails = []; this.spare = [];
    this.ballGeo = new THREE.IcosahedronGeometry(0.42, 1);
    this.ballMat = new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: 0.5 });
    this.hotMat = new THREE.MeshStandardMaterial({ color: 0x2a1512, emissive: 0xc8401a, emissiveIntensity: 1.2 });
    this.plankGeo = new THREE.BoxGeometry(1.1, 0.12, 0.28); this.plankMat = new THREE.MeshLambertMaterial({ color: 0x8a5f36 });
    this.planks = [];
    this.gulls = this.flock(16);
  }
  /** Một hình khói, lửa… quay mặt về máy quay. o: {s0, s1: cỡ đầu, cuối, life, v: vận tốc, grow, a: độ đục, spin, wait} */
  puff(kind, x, y, z, o = {}) {
    let s = this.pool.pop();
    if (!s) { if (this.live.length > 240) return; s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); this.scene.add(s); }
    s.material.map = arts()[kind]; s.material.rotation = o.rot ?? Math.random() * 6; s.visible = false;
    s.position.set(x, y, z); s.renderOrder = 5;
    this.live.push({ s, t: -(o.wait ?? 0), life: o.life ?? 1, s0: o.s0 ?? 1, s1: o.s1 ?? 3, v: o.v ?? [0, 1, 0], a: o.a ?? 1, spin: o.spin ?? 0, tall: o.tall ?? 1 });
  }
  /** Vệt bay của một viên đạn: gọi add(vị trí) mỗi khung, end() khi đạn chạm đích thì vệt tự tan. */
  trail(foe) {
    const q = this.spare.pop() ?? { m: new THREE.Mesh(trailGeo()), g: new THREE.Sprite(), pts: [] }, col = foe ? 0xff5a22 : 0xffb84a;
    q.m.material = Fx[foe ? 'trailFoe' : 'trailMine'] ??= trailMat(foe); q.g.material = Fx[foe ? 'glowFoe' : 'glowMine'] ??= new THREE.SpriteMaterial({ map: arts().glow, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    q.m.frustumCulled = false; q.m.renderOrder = 4; q.g.renderOrder = 4; q.g.scale.setScalar(foe ? 2.8 : 2.4); q.g.visible = false; q.pts.length = 0; q.done = false;
    q.add = (p) => { q.pts.unshift({ x: p.x, y: p.y, z: p.z, t: 0 }); if (q.pts.length > TRAIL) q.pts.pop(); q.g.position.copy(p); q.g.visible = true; };
    q.end = () => { q.done = true; q.g.visible = false; };
    this.scene.add(q.m, q.g); this.trails.push(q);
    return q;
  }
  comet(q, dt) {
    const { position: P, dir: D, age: A } = q.m.geometry.attributes, n = q.pts.length;
    for (const p of q.pts) p.t += dt;
    for (let i = 0; i < TRAIL; i++) { const p = q.pts[Math.min(i, n - 1)], a = q.pts[Math.max(0, Math.min(i, n - 1) - 1)], b = q.pts[Math.min(i + 1, n - 1)]; for (const j of [i * 2, i * 2 + 1]) { P.setXYZ(j, p.x, p.y, p.z); D.setXYZ(j, a.x - b.x, a.y - b.y, a.z - b.z); A.setX(j, i >= n ? 1 : Math.min(1, p.t / TAIL)); } }
    P.needsUpdate = D.needsUpdate = A.needsUpdate = true;
  }
  muzzle(x, y, z, a, k = 1) {
    const c = Math.cos(a), s = Math.sin(a);
    this.puff('star', x + c, y, z + s, { s0: 1.4 * k, s1: 2.6 * k, life: 0.12, v: [0, 0, 0] });
    for (let i = 0; i < 3; i++) this.puff('white', x + c * (1 + i), y, z + s * (1 + i), { s0: 0.8 * k, s1: (2 + Math.random()) * k, life: 0.7 + Math.random() * 0.5, v: [c * (5 - i), 0.8, s * (5 - i)], a: 0.85 });
  }
  /** Đạn trúng tàu: khói hồng và xanh phồng to như tranh, lửa ở giữa. */
  blast(x, y, z, k = 1) {
    this.puff('star', x, y + 0.6, z, { s0: 2 * k, s1: 4.6 * k, life: 0.16, v: [0, 0, 0] });
    this.puff('fire', x, y, z, { s0: 1.2 * k, s1: 3 * k, life: 0.4, v: [0, 1.5, 0] });
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = 0.9 * k; this.puff(i % 2 ? 'mint' : 'pink', x + Math.cos(a) * r, y + Math.random(), z + Math.sin(a) * r, { s0: 1 * k, s1: (3.2 + Math.random() * 1.6) * k, life: 0.85 + Math.random() * 0.5, v: [Math.cos(a) * 1.8, 1.4, Math.sin(a) * 1.8], wait: i * 0.04, a: 0.96 }); }
    for (let i = 0; i < 3; i++) this.chip(x, y, z);
  }
  splash(x, z, k = 1) {
    this.puff('drop', x, 1.6 * k, z, { s0: 1.2 * k, s1: 3 * k, life: 0.55, v: [0, 1.4, 0], rot: 0, tall: 1.5 });
    this.ripple(x, z, 1, 4.5 * k, 0.9);
  }
  chip(x, y, z) {
    if (this.planks.length > 60) return;
    const m = new THREE.Mesh(this.plankGeo, this.plankMat), a = Math.random() * 6.28;
    m.position.set(x, y, z); this.scene.add(m);
    this.planks.push({ m, v: new THREE.Vector3(Math.cos(a) * 5, 6 + Math.random() * 5, Math.sin(a) * 5), r: Math.random() * 9, t: 0 });
  }
  /** Vòng sóng loang trên mặt nước; col: vòng báo trước chỗ đạn cối rơi. */
  ripple(x, z, r0, r1, life, col, inner) {
    const m = new THREE.Mesh(Fx.disc ??= new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: inner ? arts().mark : arts().ring, transparent: true, depthWrite: false, color: col ?? 0xffffff }));
    m.position.set(x, 0.38, z); m.renderOrder = 1; this.scene.add(m);
    this.flat.push({ m, t: 0, r0, r1, life, keep: !!inner });
  }
  /** Vành ngắm nằm trên mặt nước. */
  disc(col) { const m = new THREE.Mesh(Fx.disc ??= new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: arts().mark, transparent: true, depthWrite: false, color: col })); m.renderOrder = 2; m.visible = false; this.scene.add(m); return m; }
  /** Chim hải âu lượn vòng quanh điểm nhìn. */
  flock(n) {
    const wing = (up) => draw(48, 24, (c) => { c.strokeStyle = '#59646e'; c.lineCap = 'round'; const w = (l, col) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(3, up ? 4 : 15); c.quadraticCurveTo(14, up ? 9 : 5, 24, 14); c.quadraticCurveTo(34, up ? 9 : 5, 45, up ? 4 : 15); c.stroke(); }; w(6, '#6c7780'); w(4, '#fbfdfc'); c.fillStyle = '#fbfdfc'; c.beginPath(); c.ellipse(24, 15, 3, 5, 0, 0, 7); c.fill(); c.fillStyle = '#e8a33a'; c.fillRect(23, 19, 2, 3); });
    const mats = [0, 1].map((u) => new THREE.SpriteMaterial({ map: wing(u), transparent: true, depthWrite: false }));
    return Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(mats[0]); s.scale.set(2.5, 1.25, 1); s.renderOrder = 7; this.scene.add(s); return { s, mats, a: Math.random() * 6.28, r: 14 + Math.random() * 42, w: (0.12 + Math.random() * 0.14) * (i % 2 ? 1 : -1), h: 13 + Math.random() * 7, ox: (Math.random() - 0.5) * 70, oz: (Math.random() - 0.5) * 50, x: null, z: 0 }; });
  }
  update(dt, eye, time) {
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const q = this.trails[i]; q.m.visible = q.pts.length > 1; if (q.m.visible) this.comet(q, dt);
      if (q.done && (!q.pts.length || q.pts[0].t > TAIL)) { q.m.removeFromParent(); q.g.removeFromParent(); this.trails.splice(i, 1); this.spare.push(q); }
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const q = this.live[i]; q.t += dt;
      if (q.t < 0) continue;
      const k = q.t / q.life;
      if (k >= 1) { q.s.visible = false; this.pool.push(q.s); this.live.splice(i, 1); continue; }
      const e = 1 - (1 - k) ** 3, w = q.s0 + (q.s1 - q.s0) * e;
      q.s.visible = true; q.s.scale.set(w, w * q.tall, 1); q.s.material.rotation += q.spin * dt;
      q.s.position.x += q.v[0] * dt * (1 - k); q.s.position.y += q.v[1] * dt; q.s.position.z += q.v[2] * dt * (1 - k);
      q.s.material.opacity = q.a * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
    }
    for (let i = this.flat.length - 1; i >= 0; i--) { const q = this.flat[i]; q.t += dt; const k = q.t / q.life; if (k >= 1) { q.m.removeFromParent(); q.m.material.dispose(); this.flat.splice(i, 1); continue; } q.m.scale.setScalar(q.r0 + (q.r1 - q.r0) * (q.keep ? k : 1 - (1 - k) ** 2)); q.m.material.opacity = q.keep ? 0.82 + 0.18 * Math.sin(q.t * 14) : 0.8 * (1 - k); }
    for (let i = this.planks.length - 1; i >= 0; i--) { const q = this.planks[i]; q.t += dt; if (q.t > 4) { q.m.removeFromParent(); this.planks.splice(i, 1); continue; } if (q.m.position.y > 0.1 || q.v.y > 0) { q.v.y -= 18 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.set(q.r * q.t, q.t * 3, q.r); } else { q.m.position.y = q.t > 3 ? -(q.t - 3) * 0.4 : 0.08; q.m.rotation.set(0, q.r, 0); } }
    for (const b of this.gulls) {
      b.a += b.w * dt;
      b.x ??= eye.x; if (Math.abs(eye.x - b.x) > 95) b.x = eye.x + Math.sign(eye.x - b.x) * 90; if (b.z0 === undefined || Math.abs(eye.z - b.z0) > 80) b.z0 = eye.z;
      b.s.position.set(b.x + b.ox + Math.cos(b.a) * b.r, b.h + Math.sin(time + b.r), b.z0 + b.oz + Math.sin(b.a) * b.r * 0.7);
      b.s.material = b.mats[Math.sin(time * 5 + b.r * 9) > 0.2 && Math.sin(time * 0.7 + b.r) > -0.3 ? 1 : 0];
    }
  }
}

let floats, box;
/** Rương sơn đỏ nẹp đồng mở nắp, vàng đầy có ngọn, quầng sáng vàng trên mặt nước: nhìn từ trên cao vẫn nhận ra ngay. */
function treasure() {
  box ??= (() => {
    const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x8c2318 }), dark = new THREE.MeshLambertMaterial({ color: 0x3a130c }), brass = new THREE.MeshStandardMaterial({ color: 0xe0a030, roughness: 0.4, metalness: 0.3 }), gold = new THREE.MeshStandardMaterial({ color: 0xffc62e, emissive: 0xc87808, emissiveIntensity: 0.55, roughness: 0.35 });
    const put = (geo, m, x, y, z, rx = 0, to = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.x = rx; q.castShadow = q.receiveShadow = true; to.add(q); return q; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    put(B(1.5, 0.62, 0.95), wood, 0, 0.42, 0); put(B(1.36, 0.02, 0.81), dark, 0, 0.74, 0);
    for (const x of [-0.7, -0.25, 0.25, 0.7]) put(B(0.1, 0.66, 1), brass, x, 0.42, 0);
    for (const z of [-0.46, 0.46]) put(B(1.56, 0.08, 0.08), brass, 0, 0.73, z);
    const lid = new THREE.Group(); lid.position.set(0, 0.74, -0.47); lid.rotation.x = -1.15; g.add(lid);
    const dome = new THREE.CylinderGeometry(0.475, 0.475, 1.5, 12, 1, false, 0, PI).rotateZ(PI / 2).rotateX(PI / 2).rotateX(-PI / 2);
    put(dome, wood, 0, 0, 0.47, 0, lid); for (const x of [-0.7, 0, 0.7]) put(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12, 1, false, 0, PI).rotateZ(PI / 2), brass, x, 0, 0.47, 0, lid);
    const heap = put(new THREE.SphereGeometry(0.62, 10, 6), gold, 0, 0.72, 0.02); heap.scale.set(1.05, 0.5, 0.62);
    const coin = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 8);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + (i % 5) * 0.13, c = put(coin, gold, Math.cos(a) * r, 1.04 - r * 0.42, Math.sin(a) * r * 0.55, Math.sin(i * 3) * 0.6); c.rotation.z = Math.cos(i * 5) * 0.6; }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: draw(64, 64, (c) => { const q = c.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,110,.95)'); q.addColorStop(0.5, 'rgba(255,176,50,.4)'); q.addColorStop(1, 'rgba(255,160,30,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, opacity: 0.45, blending: THREE.AdditiveBlending }));
    halo.position.y = 0.2; halo.renderOrder = 0.5; g.add(halo);
    return g;
  })();
  return box.clone();
}
/** Đồ trôi trên biển. kind: crate thùng hàng, wreck mảnh xác tàu, chest rương báu kê trên bè ván. */
export function floating(kind = 'crate') {
  const make = (f) => { const k = new Props(); f(k); return k.build(); };
  floats ??= {
    crate: [(k) => k.crate(0, -0.45, 0, 1.25, 0.2), (k) => k.bar('plank', [-0.6, 0.1, 0], [0.6, 0.1, 0], 0.5, { n: 10 }), (k) => { k.crate(0, -0.45, 0, 1.25, 0.2); k.crate(1.1, -0.6, 0.6, 0.9, 0.9); }].map(make),
    wreck: [
      (k) => { for (let i = 0; i < 4; i++) k.box('plank', Math.sin(i * 2.1) * 0.5, 0.02 + i * 0.05, (i - 1.5) * 0.55, 2.8 - (i % 3) * 0.6, 0.12, 0.46, { ry: (i - 1.5) * 0.16, grain: 1, t: 0.8 }); k.box('beam', 0.3, 0.2, 0, 0.24, 0.2, 2.2, { grain: 1, t: 0.7 }); },
      // khúc cột buồm gãy còn vướng vải
      (k) => { k.bar('log', [-2, 0.1, 0], [2, 0.24, 0.3], 0.2, { t: 0.8 }); k.bar('beam', [-0.6, 0.3, -1.1], [-0.4, 0.3, 1.3], 0.1, { t: 0.8 }); k.box('sail', 0.7, 0.16, 0.8, 1.8, 0.05, 1.3, { ry: 0.3 }); },
      (k) => { k.bar('plank', [-0.6, 0.12, 0.6], [0.6, 0.12, 0.7], 0.48, { n: 10 }); k.box('plank', 0.2, 0.04, -0.4, 2.3, 0.12, 0.5, { ry: 0.4, grain: 1, t: 0.8 }); k.box('plank', -0.7, 0.04, -0.9, 1.6, 0.12, 0.44, { ry: -0.5, grain: 1, t: 0.7 }); },
    ].map(make),
    chest: [(k) => { for (let i = 0; i < 4; i++) k.box('plank', 0, 0.02, (i - 1.5) * 0.52, 2.5 - (i % 2) * 0.4, 0.14, 0.46, { grain: 1, t: 0.85 }); }].map(make),
  };
  const l = floats[kind], m = l[(Math.random() * l.length) | 0].make();
  if (kind === 'chest') m.add(treasure());
  return m;
}
