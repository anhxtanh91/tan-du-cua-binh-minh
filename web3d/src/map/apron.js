// Lối vào trước cổng thành phố trên bản đồ lớn: đá lát thưa dần rồi tan vào đường đất, lối đất tự uốn cho khớp chỗ và bề rộng con đường người chơi đã tô tới cổng.
import * as THREE from 'three';
import { ROAD_TEX, customLambert } from '../bake.js';
import { G } from '../city/kit.js';
import { tex } from '../materials.js';
import { CELL } from './terrain.js';

const IN = 13, OUT = 34, SIDE = 17;                 // tấm đất: vào trong cổng, ra ngoài cổng, sang hai bên (m)
const START = 13;                                    // từ cổng ra chừng này thì lối đất phải trùng với đường đã tô
const PLAIN = { off: 0, slope: 0, half: 2.1, at: START, end: 17 };

function material(tiles, gate, road) {
  const dirt = tex(ROAD_TEX, true).clone();
  dirt.needsUpdate = true; dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping; dirt.magFilter = THREE.NearestFilter; dirt.minFilter = THREE.NearestMipmapLinearFilter; dirt.generateMipmaps = true;
  const m = customLambert({ tTiles: { value: tiles }, tRoad: { value: dirt }, uGate: { value: gate }, uRoad: { value: road.a }, uEnd: { value: road.b } }, /* glsl */`
    vec2 p = vec2(vUv0.x, 1.0 - vUv0.y), d = p - uGate.xy, ws = vWpos.xz, pix = floor(ws * 24.0) / 24.0;
    float t = dot(d, uGate.zw), lat = d.x * uGate.w - d.y * uGate.z, at = uEnd.x;
    // tim đường: ở cổng nằm giữa và đi thẳng, tới "at" thì trùng chỗ và hướng của đường đã tô
    float s = clamp((t + 3.0) / (at + 3.0), 0.0, 1.0), mid = t > at ? uRoad.x + uRoad.y * (t - at) : uRoad.x * s * s * (3.0 - 2.0 * s) + uRoad.y * (at + 3.0) * s * s * (s - 1.0);
    float half_ = mix(4.5, uRoad.z, smoothstep(-1.0, at * 0.85, t));
    float j = (vnoise(ws * 1.7) - 0.5) * 0.5 + (vnoise(ws * 5.3) - 0.5) * 0.2 + (hsh(floor(ws * 56.0)) - 0.5) * 0.16;
    j *= mix(1.0, 0.35, smoothstep(at * 0.5, at, t));      // sát đường đã tô thì mép phẳng như nó
    float in_ = half_ - abs(lat - mid) + j, tip = uEnd.y - t + (vnoise(pix * 0.9) - 0.5) * 3.0 + j;
    if (in_ < 0.0 || tip < 0.0) discard;
    vec3 stone = textureGrad(tTiles, vec3(p * 0.25, ${G.đáRêu}.0), dFdx(p) * 0.25, dFdy(p) * 0.25).rgb;
    float isStone = step(stone.g - stone.b, stone.g * 0.36);
    // từng viên đá còn hay mất: số ngẫu nhiên theo ô của viên đá trong ảnh lát (5 viên mỗi 4 m, so le)
    vec2 q = p * 1.25; float row = floor(q.y); vec2 cell = vec2(floor(q.x - mod(row, 2.0) * 0.5 + 0.2), row);
    float gone = t + (hsh(cell + 3.7) - 0.5) * 9.0 + (vnoise(p * 0.4) - 0.5) * 3.0;
    // đất lấn vào khe đá từ ngoài vào, từ giữa lối ra hai mép
    if (t + (vnoise(pix * 0.8) - 0.5) * 7.0 + j * 2.0 + smoothstep(0.0, 3.5, in_) * 3.0 < -3.0) discard;
    vec2 wq = floor(ws * 24.0) / 24.0;
    vec3 c = texture2D(tRoad, vec2(wq.x, -wq.y) / 2.6).rgb * mix(0.72, 1.0, smoothstep(0.0, 0.22, in_));
    if (isStone > 0.5 && gone < 4.0) c = stone * (0.72 + 0.16 * vnoise(p * 0.13)) * mix(1.0, 0.93, smoothstep(-2.0, 4.0, t));
    diffuseColor.rgb = c * forest_shadow(ws);`);
  return m;
}

/** Bốn lối vào của thành phố t (TownSite). */
export class Aprons {
  constructor(t, tiles) {
    this.t = t; this.n = 0;
    this.list = t.plan.gates.map((g) => {
      const road = { a: new THREE.Vector3(0, 0, 2.1), b: new THREE.Vector2(START, 17) }, a = -IN, b = OUT, pos = [], uv = [];
      for (const [u, v] of [[a, -SIDE], [a, SIDE], [b, -SIDE], [b, SIDE]]) { const x = g.x + g.nx * u + g.nz * v, z = g.z + g.nz * u - g.nx * v; pos.push(x, 0.05, z); uv.push(x, z); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      geo.setIndex([0, 2, 1, 1, 2, 3]);
      const m = new THREE.Mesh(geo, material(tiles, new THREE.Vector4(g.x, g.z, g.nx, g.nz), road));
      m.receiveShadow = true; t.group.add(m);
      return { g, road, m };
    });
  }
  /** Tim đường đã tô cách cổng g một khoảng d: {off, half} so với giữa cổng, null nếu không có. */
  cut(terrain, g, d) {
    const { x: X, z: Z } = this.t.group.position, soil = (ix, iz) => terrain.at(ix, iz)?.p?.[1] ?? 0, STEP = 0.1;
    const on = (v) => {
      const x = (X - (g.x + g.nx * d + g.nz * v)) / CELL, z = (Z + g.z + g.nz * d - g.nx * v) / CELL, a = Math.floor(x), b = Math.floor(z), u = x - a, w = z - b;
      return (soil(a, b) * (1 - u) + soil(a + 1, b) * u) * (1 - w) + (soil(a, b + 1) * (1 - u) + soil(a + 1, b + 1) * u) * w > 0.5;
    };
    let best = null, from = null;
    for (let v = -SIDE + 3; v <= SIDE - 3; v += STEP) {
      if (on(v)) from ??= v;
      else if (from !== null) { const off = (from + v - STEP) / 2, half = (v - from) / 2; if (half > 0.7 && half < 6 && (!best || Math.abs(off) < Math.abs(best.off))) best = { off, half }; from = null; }
    }
    return best;
  }
  /** Dò lại đường quanh bốn cổng; every > 1 thì chỉ làm mỗi từng ấy lần gọi (lúc đang vẽ trong F2). */
  fit(terrain, every = 1) {
    if (this.n++ % every) return;
    for (const { g, road } of this.list) {
      let r = PLAIN;
      for (const at of [START, 16, 19, 22, 25]) {
        const p = this.cut(terrain, g, at), q = p && (this.cut(terrain, g, at + 3) ?? p);
        if (p) { const slope = THREE.MathUtils.clamp((q.off - p.off) / 3, -1.2, 1.2); r = { off: p.off, slope, half: p.half, at, end: at + 2.5 }; break; }
      }
      road.a.set(r.off, r.slope, r.half); road.b.set(r.at, r.end);
    }
  }
}
