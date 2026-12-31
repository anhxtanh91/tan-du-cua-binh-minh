// Không khí ngoài trời quanh Kael: sương là là mặt đất (sớm, tối, sau mưa; dày ở hồ, sông, rừng Blackmist, nghĩa địa), đom đóm, lá rơi, bươm bướm,
// vòng nước và cá quẫy trên sông hồ, bụi đất dưới chân khi chạy. Cũng là nơi đặt gió, giờ nấu bếp, màu khói cho engine/air.js.
import * as THREE from 'three';
import { AIR, NOISE } from '../engine/air.js';
import { BEND, BEND_PARS } from '../engine/bend.js';
import { shared } from '../materials.js';
import { within } from './towns.js';
import { wood } from './wild.js';
import { zoneAt } from './zones.js';
import { relief } from './relief.js';

const CELL = 10, FAR = 5, NEAR = CELL * FAR, BOX = 44, RINGS = 8, { clamp, lerp, smoothstep: ramp } = THREE.MathUtils;
const rnd = (a, b, k = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Đỉnh nhọn quanh giờ m (phút), rộng w phút mỗi bên. */
const peak = (t, m, w) => { const d = Math.abs(((t - m + 2160) % 1440) - 720); return 1 - ramp(d, w * 0.35, w); };
/** Sương dày bao nhiêu theo giờ: đỉnh lúc 5 giờ rưỡi sáng, tối lảng bảng, trưa tan hết. */
export const mistAt = (t) => Math.max(peak(t, 330, 170), 0.5 * peak(t, 1440, 330), 0.38 * peak(t, 1150, 110));
/** Nhà nhà nổi lửa: sáng, trưa, chiều tối; giờ khác chỉ còn khói mỏng. */
export const mealAt = (t) => Math.max(0.28, peak(t, 390, 110), 0.85 * peak(t, 700, 80), peak(t, 1090, 140));

const quads = (n, attrs) => {
  const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.setIndex(p.index); g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv);
  for (const [name, size, data] of attrs) g.setAttribute(name, new THREE.InstancedBufferAttribute(data ?? new Float32Array(n * size), size));
  g.instanceCount = n; return g;
};
const OFF = 'gl_Position = vec4(2.0, 2.0, 2.0, 1.0);', AXES = 'vec3 rx = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), ry = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);';
const add = (scene, geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.raycast = () => {}; scene.add(m); return m; };

export class Ambience {
  constructor(ch) {
    this.ch = ch; this.foot = 0; this.wait = 1; this.wooded = this.damp = 0; this.color = new THREE.Color();
    const U = this.U = { ...BEND, uTime: shared.uTime, uChart: shared.uChart, uGust: AIR.uGust, uKael: shared.uPlayerPos, uScr: shared.uPlayerScr, uCut: shared.uCutR, uMist: { value: 0 }, uHaunt: { value: 0 }, uMistTone: { value: new THREE.Color() }, uAt: { value: new THREE.Vector3() }, uGlow: { value: 0 }, uLeaf: { value: 0 }, uWing: { value: 0 }, uDay: { value: 1 } };
    this.mist = this.makeMist(U); this.motes = this.makeMotes(U); this.water = this.makeWater(U);
  }

  // ------------------------------------------------------------ sương
  makeMist(uniforms) {
    const side = FAR * 2 + 1, n = this.n = side * side, geo = quads(n, [['iAt', 4], ['iW', 2]]);
    return add(this.ch.scene, geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
      vertexShader: BEND_PARS + `attribute vec4 iAt; attribute vec2 iW; uniform float uTime, uMist, uHaunt, uGust, uChart; uniform vec3 uAt, uKael; varying vec2 vUv; varying float vA, vS;
        void main() { vec3 p = iAt.xyz; float ph = fract(iAt.x * 0.37 + iAt.z * 0.71) * 6.28; p.x += sin(uTime * 0.09 + ph) * 2.6; p.z += cos(uTime * 0.07 + ph * 1.7) * 1.2;
          float d = distance(p.xz, uAt.xz), k = distance(p.xz, uKael.xz);
          vA = (iW.x * uMist + iW.y * uHaunt) * (1.0 - smoothstep(${NEAR - 14}.0, ${NEAR - 3}.0, d)) * (0.2 + 0.8 * smoothstep(3.0, 12.0, k)) * (0.85 + 0.15 * sin(uTime * 0.23 + ph * 3.0));
          vUv = uv; vS = ph; vec3 c = p + vec3(position.x, (position.y + 0.5) * 0.38, 0.0) * iAt.w; c.y += bend(p.xz);      // đứng thẳng song song với hình cây, nghiêng đi là cắt ngang thân cây
          gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.0); if (vA < 0.006 || uChart > 0.5) ${OFF} }`,
      fragmentShader: NOISE + `uniform float uTime, uGust, uCut; uniform vec2 uScr; uniform vec3 uMistTone; varying vec2 vUv; varying float vA, vS;
        void main() { vec2 q = vUv - 0.5; float r = 1.0 - smoothstep(0.1, 0.5, length(q)), t = uTime * (0.05 + 0.02 * uGust);
          float f = vn(vec2(vUv.x * 5.0 - t * 3.0, vUv.y * 2.2) + vS * 9.0) * 0.6 + vn(vec2(vUv.x * 11.0 - t * 5.0, vUv.y * 5.0 + t) + vS * 5.0) * 0.4;
          float a = vA * r * smoothstep(0.18, 0.78, f + r * 0.25) * mix(0.22, 1.0, smoothstep(0.5, 2.6, length(gl_FragCoord.xy - uScr) / uCut));      // quanh Kael thì loãng ra
          if (a < 0.004) discard; gl_FragColor = vec4(uMistTone, a); }`,
    }), 5);
  }
  /** Chỗ (x, z) đọng sương bao nhiêu: [lúc sớm tối, cả ban ngày]. */
  damping(x, z) {
    const { map } = this.ch, T = map.terrain, wet = (r) => [[r, 0], [-r, 0], [0, r], [0, -r]].reduce((s, [a, b]) => s + (T.sample(x + a, z + b)?.wet ? 0.25 : 0), 0);
    const w = Math.max(T.sample(x, z)?.wet ? 1 : 0, wet(5), 0.7 * wet(11)), f = wood(x, z), zone = zoneAt(x, z), black = zone === 4 && !map.towns.some((t) => within(t, x, z, 12)) ? 1 : 0;
    const grave = this.graves.some((g) => Math.hypot(g.x - x, g.z - z) < 13) ? 1 : 0, high = relief.on ? clamp(relief.h(x, z) / 22, 0, 1) : 0;
    return [clamp(0.2 + 0.7 * w + 0.35 * f + 0.25 * black + 0.4 * grave, 0, 1) * (1 - 0.5 * high), clamp(black * (0.35 + 0.45 * f) + 0.5 * grave, 0, 0.8)];
  }
  spread(pos) {
    const cx = Math.round(pos.x / CELL), cz = Math.round(pos.z / CELL), { objects } = this.ch.map;
    if (this.tombs !== objects.length) { this.tombs = objects.length; this.graves = objects.filter((o) => /^xây:(mộ|bia mộ)/.test(o.p)); }
    if (this.cx === cx && this.cz === cz) return;
    this.cx = cx; this.cz = cz;
    const old = this.cells ?? new Map(), now = this.cells = new Map(), { iAt, iW } = this.mist.geometry.attributes, T = this.ch.map.terrain; let i = 0;
    for (let b = -FAR; b <= FAR; b++) for (let a = -FAR; a <= FAR; a++, i++) {
      const u = cx + a, v = cz + b, k = `${u},${v}`; let c = old.get(k);
      if (!c) { const x = (u + rnd(u, v) - 0.5) * CELL, z = (v + rnd(u, v, 1) - 0.5) * CELL, s = T.sample(x, z); c = [x, (s?.wet ? s.lev : s?.y ?? 0) + 0.1, z, 13 + 7 * rnd(u, v, 2), ...this.damping(x, z)]; }
      now.set(k, c); iAt.setXYZW(i, c[0], c[1], c[2], c[3]); iW.setXY(i, c[4], c[5]);
    }
    iAt.needsUpdate = iW.needsUpdate = true;
    let f = 0, w = 0; for (const c of now.values()) if (Math.hypot(c[0] - pos.x, c[2] - pos.z) < 24) { f += wood(c[0], c[2]); w++; }
    this.near = f / Math.max(1, w); this.towned = this.ch.map.towns.find((t) => within(t, pos.x, pos.z))?.id;
  }

  // ------------------------------------------------------------ đom đóm, lá rơi, bươm bướm
  makeMotes(uniforms) {
    const N = 176, seed = new Float32Array(N * 4), kind = new Float32Array(N); for (let i = 0; i < N; i++) { for (let k = 0; k < 4; k++) seed[i * 4 + k] = rnd(i, k, 5); kind[i] = i < 80 ? 0 : i < 156 ? 1 : 2; }
    return add(this.ch.scene, quads(N, [['seed', 4, seed], ['kind', 1, kind]]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: BEND_PARS + `attribute vec4 seed; attribute float kind; uniform float uTime, uGust, uGlow, uLeaf, uWing, uChart; uniform vec3 uAt; varying vec2 vUv; varying vec4 vC; varying float vK, vFold;
        void main() { float t = uTime, a = 1.0, size, lean = 0.0; vec2 drift, sq = vec2(1.0); float y; vUv = uv; vK = kind;
          if (kind < 0.5) { drift = vec2(sin(t * 0.5 + seed.x * 40.0), cos(t * 0.4 + seed.y * 40.0)) * 1.5; y = 0.35 + seed.z * 2.1 + sin(t * 0.8 + seed.z * 50.0) * 0.35; size = 0.34;
            a = smoothstep(0.0, 0.9, sin(t * (0.8 + seed.x) + seed.y * 60.0)) * step(seed.w, uGlow); vC = vec4(mix(vec3(0.42, 0.95, 0.2), vec3(0.95, 0.85, 0.2), step(0.7, seed.x)), a); }
          else if (kind < 1.5) { float fall = seed.z * 7.0 + t * (0.45 + seed.x * 0.35); drift = vec2(t * uGust * 0.55 + sin(t * 1.1 + seed.x * 30.0) * 0.8, t * 0.14 + cos(t * 0.9 + seed.y * 20.0) * 0.4); y = 7.0 - mod(fall, 7.0); size = 0.15; sq.x = 0.35 + 0.65 * abs(sin(t * (1.6 + seed.y) + seed.x * 20.0));
            a = step(seed.w, uLeaf) * smoothstep(0.0, 0.25, y); vC = vec4(seed.x < 0.4 ? vec3(0.5, 0.26, 0.05) : seed.x < 0.75 ? vec3(0.34, 0.36, 0.06) : vec3(0.52, 0.12, 0.04), a); }
          else { float w = t * (0.28 + seed.x * 0.16) + seed.y * 30.0; drift = vec2(sin(w) * 2.6 + sin(w * 2.7) * 0.8, cos(w * 0.8) * 2.0); y = 0.7 + 0.45 * sin(w * 1.9) + 0.1 * sin(t * 13.0 + seed.x * 9.0); size = 0.17 + 0.05 * seed.x; float beat = sin(t * 14.0 + seed.z * 20.0) * step(-0.75, sin(w * 3.1)); sq.x = 0.35 + 0.65 * abs(beat); lean = sin(w) * 0.5;
            a = step(seed.w, uWing); vC = vec4(seed.z < 0.35 ? vec3(0.78, 0.74, 0.58) : seed.z < 0.7 ? vec3(0.85, 0.34, 0.04) : vec3(0.14, 0.32, 0.72), a); }
          vec3 p; p.xz = uAt.xz + mod(seed.xy * ${BOX}.0 + drift - uAt.xz, ${BOX}.0) - ${BOX / 2}.0; p.y = uAt.y + y; vec2 e = abs(p.xz - uAt.xz) / ${BOX / 2}.0; vC.a *= 1.0 - smoothstep(0.82, 1.0, max(e.x, e.y));
          vC.a *= smoothstep(9.0, 13.0, distance(p, cameraPosition));
          ${AXES} p.y += bend(p.xz); gl_Position = projectionMatrix * viewMatrix * vec4(p + (rx * (sq.x * position.x * cos(lean) - position.y * sin(lean)) + ry * (sq.x * position.x * sin(lean) + position.y * cos(lean))) * size, 1.0); vFold = 1.0 - sq.x; if (vC.a < 0.01 || uChart > 0.5) ${OFF} }`,
      // lá 7 x 7, bướm 15 x 15 điểm ảnh; đom đóm là một chấm sáng có quầng
      fragmentShader: `uniform float uDay; varying vec2 vUv; varying vec4 vC; varying float vK, vFold;
        void main() {
          if (vK < 0.5) { vec2 q = (floor(vUv * 11.0) + 0.5) / 11.0 - 0.5; float d = length(q), g = d < 0.1 ? 1.0 : 0.34 * pow(max(0.0, 1.0 - d * 2.0), 2.0); gl_FragColor = vec4(vC.rgb * g * vC.a * (d < 0.1 ? 1.5 : 1.0), 0.0); return; }
          float lit = 0.16 + 0.84 * uDay;
          if (vK < 1.5) { vec2 q = floor(vUv * 7.0) - 3.0; if (abs(q.x + q.y) * 0.5 + abs(q.x - q.y) * 1.1 > 3.4) discard; vec3 c = vC.rgb * (q.x == q.y ? 0.62 : q.x > q.y ? 1.12 : 0.88) * lit; gl_FragColor = vec4(c, 1.0) * vC.a; return; }
          vec2 q = (floor(vUv * 15.0) + 0.5) / 15.0 - 0.5; float x = abs(q.x), y = q.y - x * vFold * 0.7; vec3 c = vC.rgb;      // gập cánh thì hai cánh chụm lên thành chữ V
          vec2 u = vec2(x - 0.24, y - 0.15), l = vec2(x - 0.16, y + 0.15); u = vec2(u.x * 0.8 + u.y * 0.6, u.y * 0.8 - u.x * 0.6);
          float up = length(u / vec2(0.27, 0.165)), low = length(l / vec2(0.15, 0.17)), wing = min(up, low);
          if (x < 0.05 && abs(q.y) < 0.23) c = vec3(0.035, 0.022, 0.015); else { if (wing > 1.0) discard; c *= up < low ? mix(1.1, 0.72, up) : 0.7; if (wing > 0.74) c *= 0.16; else if (up < 1.0 && length(u - vec2(0.09, 0.0)) < 0.05) c *= 0.3; }
          gl_FragColor = vec4(c * lit, 1.0) * vC.a; }`,
    }), 6);
  }

  // ------------------------------------------------------------ vòng nước, cá quẫy
  makeWater(uniforms) {
    this.rings = Array.from({ length: RINGS }, () => ({ t: 9, x: 0, y: -99, z: 0, fish: 0, dir: 1 }));
    const geo = quads(RINGS * 2, [['iAt', 4], ['iF', 3]]);
    return add(this.ch.scene, geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
      vertexShader: BEND_PARS + `attribute vec4 iAt; attribute vec3 iF; uniform float uChart; varying vec2 vUv; varying vec3 vF; varying float vT;
        void main() { float t = iAt.w; vUv = uv; vF = iF; vT = t; vec3 p = iAt.xyz; p.y += bend(iAt.xz); bool on = t < (iF.x > 0.5 ? 0.62 : 1.9);
          if (iF.x < 0.5) p += vec3(position.x, 0.0, -position.y) * (1.0 + iF.y * 0.7) * 2.0;
          else { ${AXES} float u = t / 0.62, g = (u - 0.5) * -2.3 * iF.z; vec2 c = vec2(position.x * iF.z, position.y * 0.5); c = mat2(cos(g), sin(g), -sin(g), cos(g)) * c * 0.62; p += rx * (c.x + (u - 0.5) * 1.1 * iF.z) + vec3(0.0, 2.6 * u * (1.0 - u) - 0.12, 0.0) + ry * c.y; on = on && iF.y > 0.5; }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (!on || uChart > 0.5) ${OFF} }`,
      fragmentShader: `uniform float uDay; varying vec2 vUv; varying vec3 vF; varying float vT; float drop(vec2 q, vec2 c) { return step(length(q - c), 1.0); }
        void main() { float lit = 0.22 + 0.78 * uDay;
          if (vF.x < 0.5) { vec2 q = (floor(vUv * 44.0) + 0.5) / 44.0 - 0.5; float r = length(q) * 2.0, k = vT / 1.9, a = 0.0; for (int i = 0; i < 3; i++) { float w = k * 1.15 - float(i) * 0.2; if (w > 0.0) a = max(a, step(abs(r - w), 0.035) * (1.0 - w)); }
            a *= step(r, 1.0) * (1.0 - k) * 0.8; if (a < 0.02) discard; gl_FragColor = vec4(vec3(0.75, 0.9, 0.95) * lit, a); return; }
          vec2 q = floor(vUv * vec2(16.0, 9.0)) - vec2(8.0, 4.0); float body = 1.0 - length(q / vec2(6.4, 3.9) - vec2(0.16, 0.0)), tail = step(q.x, -4.0) * step(abs(q.y), -q.x - 3.4) * step(-8.0, q.x);
          if (body < 0.0 && tail < 0.5) discard; vec3 c = q.y > 0.5 ? vec3(0.025, 0.07, 0.12) : q.y < -0.5 ? vec3(0.5, 0.54, 0.48) : vec3(0.13, 0.23, 0.29); if (q.x == 4.0 && q.y == 1.0) c = vec3(0.01); gl_FragColor = vec4(c * lit, 1.0); }`,
    }), 4);
  }
  ripple(dt, pos) {
    const T = this.ch.map.terrain;
    if (dt && (this.wait -= dt) <= 0) {
      this.wait = 0.5 + Math.random() * 1.1;
      const q = this.rings.find((r) => r.t > 2);
      for (let n = 0; q && n < 5; n++) {      // chỗ nước đủ rộng, trong khung hình
        const x = pos.x + (Math.random() - 0.5) * 34, z = pos.z - 16 + Math.random() * 24, s = T.sample(x, z);
        if (!s?.wet || ![[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([a, b]) => T.sample(x + a, z + b)?.wet)) continue;
        Object.assign(q, { t: 0, x, y: s.lev, z, fish: Math.random() < 0.22 ? 1 : 0, dir: Math.random() < 0.5 ? -1 : 1 }); break;
      }
    }
    const { iAt, iF } = this.water.geometry.attributes;
    this.rings.forEach((r, i) => { r.t += dt; iAt.setXYZW(i * 2, r.x, r.y + 0.05, r.z, r.t); iF.setXYZ(i * 2, 0, r.fish, 1); iAt.setXYZW(i * 2 + 1, r.x, r.y, r.z, r.t); iF.setXYZ(i * 2 + 1, 1, r.fish, r.dir); });
    iAt.needsUpdate = iF.needsUpdate = true;
    this.water.visible = this.rings.some((r) => r.t < 2);
  }

  // ------------------------------------------------------------
  /** preview: đang trong F2, sương thưa bớt cho dễ nhìn. */
  update(dt, pos, out, preview = false) {
    const { ch, U } = this, h = ch.host, sea = !!ch.harbour.voyage, on = out && !sea;
    this.mist.visible = this.motes.visible = on; if (!on) { this.water.visible = false; this.trail = null; return; }
    const W = ch.weather, t = preview ? 720 : ((h._minutes % 1440) + 1440) % 1440, day = h.light?.day ?? 1, dry = 1 - W.rain, after = W.wet * dry * 0.55;
    AIR.uGust.value = W.wind; AIR.uMeal.value = mealAt(t) * (0.35 + 0.65 * dry); AIR.uDark.value = 1 - day;
    const tone = this.color.copy(ch.fog.color); AIR.uTone.value.copy(tone).lerp(WHITE, 0.3 * day); U.uMistTone.value.copy(tone).lerp(WHITE, 0.06 + 0.4 * day);
    if (day < 0.5) U.uMistTone.value.lerp(MOON, 0.6 * (1 - 2 * day));
    this.spread(pos);
    const k = 1 - Math.exp(-dt * 0.8), night = clamp(1 - day * 1.7, 0, 1), elf = this.towned === 'sylvalen', f = elf ? 1 : this.towned ? 0.12 : this.near;
    U.uMist.value = clamp(mistAt(t) + after, 0, 1) * 0.44 * (preview ? 0 : 1) * (1 - 0.5 * W.rain); U.uHaunt.value = preview ? 0 : 0.27;
    this.wooded += (f - this.wooded) * (this.seen ? k : 1); this.seen = true;
    U.uAt.value.set(pos.x, pos.y, pos.z); U.uDay.value = clamp(day * (1 - 0.35 * W.dark), 0, 1);
    U.uGlow.value = night * dry * (0.25 + 0.75 * this.wooded) * (this.towned && !elf ? 0.2 : 1); U.uLeaf.value = (0.1 + 0.9 * this.wooded) * (0.5 + 0.5 * Math.min(1, W.wind)); U.uWing.value = ramp(day, 0.5, 0.9) * dry * (1 - 0.6 * W.dark) * (1 - 0.5 * this.wooded) * (this.towned && !elf ? 0.35 : 1);
    this.ripple(dt, pos);
    if (!preview) this.dust(dt, pos, W.wet);
  }
  /** Chạy trên đất khô thì tung bụi ở mỗi bước. */
  dust(dt, pos, wet) {
    const h = this.ch.host, was = this.trail, R = this.ch.horses; this.trail = { x: pos.x, z: pos.z };
    if (!was || !dt || !h._p_moving || !h._p_sprinting || R.busy || R.riding.on || wet > 0.25) { this.foot = 0.05; return; }
    if ((this.foot -= dt) > 0 || this.ch.map.terrain.sample(pos.x, pos.z)?.wet) return;
    this.foot = 0.17; const vx = clamp((pos.x - was.x) / dt, -6, 6), vz = clamp((pos.z - was.z) / dt, -6, 6);
    R.dust.puff(pos.x - vx * 0.05, pos.y, pos.z - vz * 0.05, vx, vz, 0.55);
  }
  dispose() { for (const m of [this.mist, this.motes, this.water]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}
const WHITE = new THREE.Color(1, 1, 1), MOON = new THREE.Color(0.16, 0.22, 0.34);
