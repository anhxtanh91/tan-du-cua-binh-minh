// Biển: đáy cát thoải dần từ bờ, sóng cuộn vào rồi rút ra. Dùng cho biển phía tây (frontier.js) và cọ "Biển" của F2 (editor.js, terrain.js).
// Mọi thứ suy từ khoảng cách tới bờ q (m): 0 là mép cỏ, tới BEACH là bãi cát khô, xa hơn là nước.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { shared, tex } from '../materials.js';
import { chartWater } from './overview.js';
import { SurfSound } from '../engine/audio.js';

export const SEA = 1.2;                      // mặt biển thấp hơn mặt đất, thấp hơn sông vẽ bằng cọ để sông chảy xuôi ra biển
export const BEACH = 3;                      // bề rộng bãi cát dốc xuống mép nước
export const FAR = 12;                       // xa bờ hơn thế thì đáy bằng, không cần đo tiếp
export const seaBed = (q, sea = SEA) => (q <= 0 ? 0 : q < BEACH ? (sea * q) / BEACH : sea + Math.min(1.2, (q - BEACH) * 0.16));
/** Độ ẩm của cát theo độ sâu y so với mặt cỏ: đáy sẫm dần, bãi trong tầm sóng thì ẩm. Dùng ở cả terrain.js để chỗ nối không lộ vệt. */
export const damp = (y) => Math.min(0.85, Math.max(0, (-SEA - y) * 0.8 + 0.16 * THREE.MathUtils.smoothstep(-y, SEA * 0.5, SEA * 0.72)));

/**
 * Đo lại khoảng cách tới bờ của các đỉnh biển quanh khung [x0, z0, x1, z1] (chỉ số đỉnh) rồi nặn lại đáy.
 * Đỉnh sát bờ giữ khoảng cách lẻ của nó (e.q) nên bờ cong mượt, không gợn theo ô lưới. open(ix): phía ngoài đó đã là biển sẵn; lệch chưa tới slack mét thì để yên.
 */
export function shapeSea(T, [x0, z0, x1, z1], cell, open, before, slack = 0.02) {
  const pad = Math.ceil(FAR / cell) + 2, ax = x0 - pad, az = z0 - pad, w = x1 - x0 + 2 * pad + 1, h = z1 - z0 + 2 * pad + 1, D = new Float32Array(w * h).fill(1e9), E = new Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) E[j * w + i] = T.get(ax + i, az + j);
  const shore = (i, j) => { const e = E[j * w + i]; return !(e ? e.q !== undefined || e.w : T.origin(ax + i, az + j, 0).w !== null) && !open(ax + i); };      // suối có sẵn cũng là nước: biển thông vào, không đắp bãi cát chắn ngang
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const e = E[j * w + i];
    if (e?.q === undefined) continue;
    if (!i || !j || i === w - 1 || j === h - 1) { D[j * w + i] = e.q; continue; }
    seed: for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (shore(i + a, j + b)) { D[j * w + i] = e.q; break seed; }
  }
  const step = [[-1, 0, 1], [0, -1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -2, 2.236], [1, -2, 2.236], [-2, -1, 2.236], [2, -1, 2.236]];
  const pass = (s) => {
    for (let n = 0; n < w * h; n++) {
      const k = s > 0 ? n : w * h - 1 - n, i = k % w, j = (k / w) | 0;
      let v = D[k];
      for (const [a, b, c] of step) { const p = i + a * s, q = j + b * s; if (p >= 0 && q >= 0 && p < w && q < h) v = Math.min(v, D[q * w + p] + c * cell); }
      D[k] = v;
    }
  };
  pass(1); pass(-1);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const e = E[j * w + i];
    if (e?.q === undefined) continue;
    const q = Math.min(FAR, D[j * w + i]), d = -seaBed(q);
    if (Math.abs(q - e.q) < slack && Math.abs(d - e.d) < Math.max(0.004, slack * 0.5) && e.w === q > BEACH + 0.01) continue;
    before?.(ax + i, az + j, e);
    T.set(ax + i, az + j, { ...e, q, d, s: SEA, w: q > BEACH + 0.01 });
  }
}

/** Khoảng cách tới bờ (như e.q) của đỉnh sông nằm ngay mép biển phía tây, đo dọc theo mép: hai mặt nước ở hai bên mép nhờ vậy nhấp nhô khớp nhau. */
export function brim(T, ix, iz, cell) {
  const wet = (n) => !!T.get(ix, iz + n)?.w, on = wet(0), max = (on ? FAR - BEACH : BEACH) / cell;
  let n = 1;
  while (n < max && wet(n) === on && wet(-n) === on) n++;
  return on ? BEACH + n * cell : BEACH - (n - 1) * cell;
}
export const WAVE = /* glsl */`
  uniform float uSwell;
  // x: mặt nước nhô lên (m), y: đỉnh sóng 0..1, z: pha. Đỉnh sóng chạy từ ngoài khơi vào bờ, tới bờ thì đẩy mép nước trườn lên bãi cát.
  vec3 sea_wave(vec2 p, float q) {
    float bend = sin(p.x * 0.21 + p.y * 0.17) * 0.9 + sin(p.y * 0.31 - p.x * 0.12) * 0.6;
    float ph = q * 1.02 + uTime * 1.35 + bend, s = 0.5 + 0.5 * sin(ph), crest = s * s * s;
    // sát bờ cả dải nước cùng dâng cùng rút, nên mép nước trườn lên xuống liền mạch
    float s2 = 0.5 + 0.5 * sin(ph + max(0.0, 3.2 - q) * 1.02), lift = s2 * s2 * s2;
    float set = 0.78 + 0.22 * sin(uTime * 0.23 + p.y * 0.05 + p.x * 0.05);           // đợt to đợt nhỏ
    float a = mix(0.13, 0.17, smoothstep(2.0, 6.0, q)) * (1.0 - smoothstep(9.0, 24.0, q) * 0.8) * (1.0 - smoothstep(24.0, 34.0, q));
    return vec3(a * set * min(uSwell, 1.7) * (lift * 1.35 - 0.5), crest, ph);
  }`;
/** Nước sông suối: q là toạ độ đã chia ô, dep độ sâu, fall độ dốc mặt nước. */
export const RIVER = /* glsl */`
  vec4 river_water(vec2 q, float dep, float fall) {
    const vec3 foam = vec3(0.8, 0.92, 0.9);
    float flow = vnoise(vec2(q.x * 1.4 - uTime * 0.5, q.y * 3.2 + sin(q.x) * 0.4)) * 0.6 + vnoise(q * 4.5 + vec2(-uTime * 0.9, uTime * 0.25)) * 0.4;
    float shore = 1.0 - smoothstep(0.02, 0.30, dep + (vnoise(q * 5.0 + uTime * 0.4) - 0.5) * 0.12);
    vec3 c = mix(vec3(0.12, 0.38, 0.38), vec3(0.018, 0.09, 0.12), smoothstep(0.1, 0.75, dep) * 0.8 + flow * 0.15);
    float rush = vnoise(vec2(q.x * 5.0, q.y * 5.0) + vec2(vWpos.y * 6.0 + uTime * 5.0));     // nước dốc xuống chỗ thấp: bọt trắng
    c = mix(c, foam, max(max(step(0.74, flow) * 0.5, shore * 0.55), smoothstep(0.03, 0.14, fall) * (0.08 + 0.6 * step(0.56, rush))));
    return vec4(c, mix(0.9, 0.97, shore));
  }`;
let water;
/** Nước biển. Thuộc tính đỉnh: shore cách bờ, deepness độ sâu, fresh 0 biển … 1 sông (ở cửa sông), calm độ lặng sóng (mouth.js). */
export function seaMaterial() {
  if (water) return water;
  const m = customLambert({ uChart: shared.uChart, abyss: { value: new THREE.Color(0.012, 0.075, 0.15) }, mid: { value: new THREE.Color(0.03, 0.25, 0.32) }, clear: { value: new THREE.Color(0.2, 0.52, 0.48) }, foam: { value: new THREE.Color(0.86, 0.95, 0.94) } }, /* glsl */`
    vec2 p = floor(vWpos.xz * 20.0) / 20.0;
    vec3 wv = sea_wave(p, vShore);
    float dep = vDeep + vRise;
    if (dep < 0.0 && vFresh < 0.99 && uChart < 0.5) discard;
    vec3 c = mix(clear, mid, smoothstep(0.02, 0.55, dep));
    c = mix(c, abyss, smoothstep(0.5, 1.5, dep) * 0.75);
    // lưng sóng sáng, chân sóng tối; mặt nước lấp lánh
    c *= 0.86 + 0.34 * wv.y;
    float rip = vnoise(vec2(p.x * 1.6 + uTime * 0.35, p.y * 3.0)) * 0.6 + vnoise(p * 5.0 - uTime * 0.5) * 0.4;
    c += vec3(0.05, 0.09, 0.09) * step(0.7, rip);
    // bọt: vạch trắng trên đỉnh sóng vỡ gần bờ, vệt lưới kéo theo sau, viền bọt ở mép nước
    float lace = vnoise(p * 3.2 + vec2(sin(uTime * 0.3), uTime * 0.12)), fine = vnoise(p * 9.0 + uTime * 0.25);
    float surf = (1.0 - smoothstep(5.0, 10.5, vShore)) * (1.0 - vCalm);
    float lip = step(0.90 - 0.10 * surf + (lace - 0.5) * 0.22, wv.y) * step(0.3, surf + (lace - 0.5) * 0.5);
    float back = smoothstep(0.15, 0.85, wv.y) * step(0.0, -cos(wv.z)) * surf * step(0.60, lace * 0.6 + fine * 0.4);
    float rim = 1.0 - step(0.028 + lace * 0.05, dep), film = (1.0 - smoothstep(0.03, 0.22, dep)) * step(0.52, lace * 0.5 + fine * 0.5);
    float white = max(max(lip, rim), max(back, film) * 0.62);
    c = mix(c, foam, white);
    diffuseColor = vec4(c, max(mix(0.30, 1.0, smoothstep(0.0, 0.7, dep)), white * 0.92));
    if (vFresh > 0.0) diffuseColor = mix(diffuseColor, river_water(p, max(0.0, vDeep), 1.0 - abs(normalize(cross(dFdx(vWpos), dFdy(vWpos))).y)), vFresh);
    gSoi = 0.75 * smoothstep(0.03, 0.3, dep) * (1.0 - white) * (1.0 - 0.8 * vFresh * smoothstep(0.25, 0.55, diffuseColor.r)); gSoiRough = 1.3;
    ${chartWater('vFresh', 'vShore')}`, {
    transparent: true, vertex: 'vShore = shore; vFresh = fresh; vCalm = calm; vRise = sea_wave(position.xz, shore).x * (1.0 - fresh); vDeep = deepness; transformed.y += vRise;',
  });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    prev(s);
    const io = 'varying float vShore; varying float vRise; varying float vDeep; varying float vFresh; varying float vCalm;';
    s.vertexShader = s.vertexShader.replace('void main() {', `attribute float shore; attribute float deepness; attribute float fresh; attribute float calm; ${io}\n${WAVE}\nvoid main() {`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${io}\n${WAVE}\n${RIVER}\nvoid main() {`);
  };
  m.defines = { ...m.defines, BEND_SEA: 1 };
  return water = m;
}
/** Cát của bãi biển phía tây; mép trong lởm chởm tan vào cỏ. */
function sandMaterial(x0) {
  return customLambert({ tSand: { value: tex('hd2d/ground/sand.png', true) }, uCoast: { value: x0 } }, /* glsl */`
    vec2 ws = vWpos.xz;
    float j = (vnoise(ws * 0.35) - 0.5) * 3.2 + (vnoise(ws * 1.7) - 0.5) * 1.2 + (hsh(floor(ws * 56.0)) - 0.5) * 0.5;
    float inland = max(0.0, vWpos.x - uCoast) + j * step(uCoast, vWpos.x);
    if (inland > 5.2) discard;
    vec3 c = texture2D(tSand, vec2(ws.x, -ws.y) * 0.25).rgb * mix(0.74, 1.0, 1.0 - smoothstep(4.6, 5.2, inland) * 0.9);
    // ẩm và sẫm dần theo độ sâu, cùng công thức với damp() để chỗ nối không lộ vệt
    float wet = clamp((-${SEA.toFixed(2)} - vWpos.y) * 0.8 + 0.16 * smoothstep(${(SEA * 0.5).toFixed(2)}, ${(SEA * 0.72).toFixed(2)}, -vWpos.y), 0.0, 0.85);
    diffuseColor.rgb = mix(c, c * vec3(0.12, 0.26, 0.28), wet) * forest_shadow(ws);`);
}

/**
 * Biển phía tây: từ x0 ra khơi. Bờ lượn theo z: chỗ bãi rộng, chỗ hẹp.
 * Trả về hàm sync(terrain): chỗ nào người chơi vẽ biển chạm mép x0 thì bãi cát ở đó lõm thành cửa vịnh, nước hai bên liền nhau.
 */
export function buildCoast(zone, x0, cell, z0, z1) {
  const wob = (z) => 0.95 + 0.28 * Math.sin(z * 0.071) + 0.14 * Math.sin(z * 0.19 + 1), Z = -z0, N = Math.round((z1 - z0) / cell), rows = (n) => Math.round((n * (z1 - z0)) / 460);
  let mouth = null, floor = null, still = null;       // độ xa bờ, độ sâu và độ lặng sóng của từng đỉnh dọc mép x0, 0 là đất
  const q = (x, z) => {
    const u = (x0 - x) * wob(z);
    if (!mouth) return u;
    let best = 1e9;
    const c = Math.round((z + Z) / cell);
    for (let k = 0; k <= N && k * cell - cell < best; k++) for (const n of k ? [c - k, c + k] : [c]) if (n >= 0 && n <= N) best = Math.min(best, mouth[n] + Math.hypot(u, n * cell - Z - z));
    return best;
  };
  /** Độ sâu đáy ngoài mép: ngay mép thì bằng đúng lòng sông, vịnh đã vẽ, ra xa thành đáy biển thường. */
  const bed = (x, z, o = q(x, z)) => {
    const d = seaBed(o), t = 1 - (x0 - x) / 9;
    if (!mouth || t <= 0) return d;
    const r = Math.min(N, Math.max(0, (z + Z) / cell)), n = Math.min(N - 1, Math.floor(r)), e = floor[n] + (floor[n + 1] - floor[n]) * (r - n);
    return d + (e - d) * t * t * (3 - 2 * t);
  };
  const redo = [];
  const grid = (xa, xb, nx, za, zb, nz, f, mat, dry) => {
    const pos = [], a = [], b = [], c = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = xa + ((xb - xa) * i) / nx, z = za + ((zb - za) * j) / nz, o = f(x, z);
      pos.push(x, o.y, z); a.push(o.shore ?? 0); b.push(o.deep ?? 0); c.push(0);
      if (i < nx && j < nz) { const n = j * (nx + 1) + i; ix.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    if (!dry) { g.setAttribute('shore', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('deepness', new THREE.Float32BufferAttribute(b, 1)); g.setAttribute('calm', new THREE.Float32BufferAttribute(c, 1)); g.setAttribute('fresh', new THREE.Float32BufferAttribute(new Float32Array(a.length), 1)); }
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.name = 'ground';
    zone.add(m);
    redo.push(() => {
      const p = g.attributes.position, s = g.attributes.shore, d = g.attributes.deepness, e = g.attributes.calm;
      for (let n = 0; n < p.count; n++) { const o = f(p.getX(n), p.getZ(n)); p.setY(n, o.y); s?.setX(n, o.shore); d?.setX(n, o.deep); e?.setX(n, o.calm); }
      for (const a of [p, s, d, e]) if (a) a.needsUpdate = true;
      g.computeVertexNormals();
    });
    return m;
  };
  // 8 m sát mép chia dày bằng lưới địa hình để khớp từng đỉnh; đỉnh ngoài cùng của dải dày nằm đúng trên cạnh của dải thưa
  const HEM = x0 - 8, thin = rows(260), step = (z1 - z0) / thin;
  const hem = (f) => (x, z) => {
    if (x > HEM) return f(x, z);
    const n = Math.min(thin - 1, Math.floor((z - z0) / step)), t = (z - z0) / step - n, a = f(x, z0 + n * step), b = f(x, z0 + (n + 1) * step), o = {};
    for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t;
    return o;
  };
  const sand = (x, z) => { const o = q(x, z), d = bed(x, z, o); return { y: 0.03 * (x === x0 && d < 0.01) - d }; };
  grid(x0 - 24, HEM, 22, z0, z1, thin, sand, sandMaterial(x0), true);
  grid(HEM, x0, 12, z0, z1, N, hem(sand), sandMaterial(x0), true);
  const s = (x, z) => { const o = q(x, z); return { y: -SEA, shore: o, deep: bed(x, z, o) - SEA, calm: mouth && x > HEM ? still[Math.min(N, Math.max(0, Math.round((z + Z) / cell)))] * (1 - (x0 - x) / 8) : 0 }; };
  grid(x0 - 40, HEM, 58, z0, z1, thin, s, seaMaterial()).renderOrder = -1;
  grid(HEM, x0, 14, z0, z1, N, hem(s), seaMaterial()).renderOrder = -1;
  grid(x0 - 160, x0 - 40, 1, z0, z1, 1, () => ({ y: -SEA, shore: 40, deep: 1.3 }), seaMaterial()).renderOrder = -1;
  let seen = 0, was = '';
  return (T) => {
    T.coast ??= (x, z) => { const o = q(x, z); return { y: -bed(x, z, o), b: 0, slope: SEA / BEACH, wet: o > BEACH + 0.01, lev: -SEA }; };
    if (seen === T.version) return;
    seen = T.version;
    const ix = Math.round(x0 / cell), m = new Float32Array(N + 1), f = new Float32Array(N + 1), c = new Float32Array(N + 1);
    let any = false;
    for (let n = 0; n <= N; n++) {
      const e = T.get(ix, n - Math.round(Z / cell));
      if (!e || (e.q === undefined && e.d > -0.02)) continue;
      // sông chảy thẳng ra mép cũng là cửa biển; bờ thoải của nó tính theo độ sâu
      m[n] = e.q ?? brim(T, ix, n - Math.round(Z / cell), cell); f[n] = -e.d; c[n] = T.brine(ix, n - Math.round(Z / cell))[2]; any = true;
    }
    const now = any ? `${m.join()};${f.join()};${c.join()}` : '';
    if (now === was) return;
    was = now;
    mouth = any ? m : null; floor = f; still = c;
    for (const r of redo) r();
  };
}

/** Mặt biển phẳng ngoài khung sửa được, để nhìn ra không thấy khoảng trống. */
export function buildFar(zone, x0, z0, x1, z1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -SEA, (z0 + z1) / 2);
  for (const [k, v] of [['shore', 40], ['deepness', 1.3], ['calm', 0], ['fresh', 0]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(4).fill(v), 1));
  const m = new THREE.Mesh(g, seaMaterial());
  m.receiveShadow = true; m.name = 'ground'; m.renderOrder = -1;
  zone.add(m);
}

/** Tiếng sóng: to dần khi Kael tới gần bờ. */
export class SeaSound {
  constructor(terrain, x0, cell) { this.T = terrain; this.x0 = x0; this.cell = cell; this.sound = new SurfSound(); this.wait = 0; this.k = 0; }
  near(p) {
    let best = Math.max(0, p.x - this.x0);
    const ix = Math.round(p.x / this.cell), iz = Math.round(p.z / this.cell), n = Math.round(18 / this.cell);
    if (this.T.hasSea) for (let j = -n; j <= n; j += 2) for (let i = -n; i <= n; i += 2) { const e = this.T.get(ix + i, iz + j); if (e?.q !== undefined && e.w) best = Math.min(best, Math.hypot(i, j) * this.cell); }
    return best;
  }
  update(dt, p, out) {
    if ((this.wait -= dt) <= 0) { this.wait = 0.4; this.k = out ? 1 - THREE.MathUtils.smoothstep(this.near(p), 3, 26) : 0; }
    this.sound.set(this.k * Math.min(1.4, 0.8 + 0.2 * shared.uSwell.value), 0.5 + 0.5 * Math.sin(shared.uTime.value * 1.35));
  }
  stop() { this.sound.stop(); }
}
