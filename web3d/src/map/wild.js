// Cây cỏ ở phần đất ngoài vùng quanh làng: không ghi trong bản đồ mà sinh ra từng ô 48 m quanh chỗ người chơi đứng, đi xa thì dọn.
// Cùng một ô lần nào cũng mọc y như nhau, mã của mỗi cây ("wild|ô x|ô z|số") ghi được vào danh sách đã xoá của F2.
// Rừng ở xa hơn tầm đó vẽ bằng tán cây phẳng trên mặt đất (Canopy).
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { Carpet } from './carpet.js';
import { TREE } from './prefabs.js';
import { relief } from './relief.js';
import { LAND, inCore } from './frontier.js';
import { CELL } from './terrain.js';
import { BEACH } from './sea.js';
import { PLANS, within } from './towns.js';
import { shade } from './vale.js';
import { isStage } from '../ch2/places.js';
import { inXom } from './hamlets.js';
import { HERDS, RARES, byStable, inYard } from '../horse/data.js';

const TILE = 48, GRID = 12, STEP = TILE / GRID, SHOW = 168, KEEP = 226, MUST = 60;
export const WILD = 'wild|';

const hash = (a, b, c = 0) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s, k) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w), l = (p, q, t) => p + (q - p) * t; return l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const inside = (x, z, [x0, z0, x1, z1], r) => ramp(0, r, x - x0) * ramp(0, r, x1 - x) * ramp(0, r, z - z0) * ramp(0, r, z1 - z);
const BLACKMIST = [-260, -1680, 620, -760], PLAIN = [560, -1000, 1300, 60];
/** Rừng dày bao nhiêu ở (x, z), 0 là đồng cỏ, 1 là rừng rậm. */
export const wood = (x, z) => ramp(0.5, 0.63, 0.62 * noise(x, z, 150, 1) + 0.38 * noise(x, z, 47, 2) + 0.15 * inside(x, z, BLACKMIST, 160) - 0.11 * inside(x, z, PLAIN, 200) + 0.1 * ramp(-1350, -1750, z) + 0.22 * shade(x, z));

/** Đồng cỏ của các bầy ngựa hoang, chỗ ngựa hiếm hay về, lòng các trường đua, khu chuồng ngựa và chỗ diễn cảnh Chương 2: chỉ có cỏ hoa, không có cây to che mắt. */
const openField = (x, z) => HERDS.some((h) => Math.hypot(h.x - x, h.z - z) < 25) || RARES.some((h) => h.spots.some(([u, v]) => Math.hypot(u - x, v - z) < 16)) || inYard(x, z, 3) || byStable(x, z, 3) || isStage(x, z);

const E = 'spr:env/', O = 'spr:hd2d/octo/';
const PINES = [0, 1, 2, 3].map((i) => `${O}pine_${i}.png`), BROAD = [`${E}tree_oak.png`, `${E}tree_oak.png`, `${E}tree_birch.png`], CLUMP = `${O}grass_clump.png`;
const MEADOW = [CLUMP, CLUMP, CLUMP, CLUMP, `${E}flower.png`, `${E}bush.png`], FLOOR = [CLUMP, `${E}fern.png`, `${E}fern.png`, `${E}bush.png`, `${E}mushroom.png`];
const pick = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];

export class Wild {
  constructor(map, zone) {
    this.map = map;
    this.tiles = new Map();
    this.group = new THREE.Group();
    this.group.name = 'wild';
    zone.add(this.group);
    this.canopy = new Canopy(zone);
  }
  clear() { for (const k of [...this.tiles.keys()]) this.drop(k); this.at = null; }
  /** Đất đai, thành phố vừa nạp xong. */
  reset() { this.clear(); this.canopy.draw(this.map); }
  /** Lúc chụp bản đồ: rừng ở đâu cũng vẽ bằng tán cây phẳng, kể cả quanh Kael và quanh làng, để cả tấm một kiểu. */
  flat(on) { this.group.visible = !on; this.canopy.whole.value = on ? 1 : 0; }

  stream(p, ms) {
    this.canopy.eye.set(p.x, p.z, SHOW - 14);
    const gap = (i, j) => Math.max(0, Math.hypot((i + 0.5) * TILE - p.x, (j + 0.5) * TILE - p.z) - TILE * 0.5);
    if (!this.at || Math.hypot(p.x - this.at.x, p.z - this.at.z) > 8) {
      this.at = { x: p.x, z: p.z };
      for (const [k, t] of this.tiles) if (gap(t.i, t.j) > KEEP) this.drop(k);
      this.queue = [];
      const n = Math.ceil(SHOW / TILE) + 1, ci = Math.floor(p.x / TILE), cj = Math.floor(p.z / TILE);
      for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = gap(i, j); if (d < SHOW && !this.tiles.has(`${i},${j}`) && this.any(i, j)) this.queue.push([d, i, j]); }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    for (const t = performance.now(); this.queue.length;) {
      if (this.queue[this.queue.length - 1][0] > MUST && performance.now() - t > ms) return;
      const [, i, j] = this.queue.pop();
      this.grow(i, j);
    }
  }
  any(i, j) { const x = i * TILE, z = j * TILE; return x < LAND.x1 && x + TILE > LAND.x0 && z < LAND.z1 && z + TILE > LAND.z0 && !(inCore(x + TILE, z) && inCore(x, z)); }

  /** Có mọc được ở đây không: không phải nước, núi, vách, đường, thành phố. Trả về vị trí đất, hoặc null. */
  soil(x, z, big, towns) {
    if (inCore(x, z) || x < LAND.x0 + 4 || x > LAND.x1 - 3 || z < LAND.z0 + 3 || z > LAND.z1 - 3 || towns.some((t) => within(t, x, z))) return false;
    const T = this.map.terrain, s = T.sample(x, z);
    if (relief.on && (relief.slope(x, z, big ? 1.6 : 0.7) > (big ? 0.5 : 0.7) || relief.cuts.some(({ box: b }) => x > b[0] && x < b[2] && z > b[1] && z < b[3]) || (big && relief.views.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + 1)))) return false;      // vách, lối leo; đỉnh mỏm ngắm cảnh thì để quang
    if (s && (s.wet || s.slope > 0.8)) return false;
    const r = big ? 2.6 : 1.1, top = s?.hill ? T.mesa.at(x, z)?.y : 0;
    if (s?.hill) return s.y === top && [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([u, w]) => T.mesa.at(x + u, z + w)?.y === top);      // trên lưng đồi, không sát mép
    for (const [u, w] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const e = T.get(Math.round((x + u) / CELL), Math.round((z + w) / CELL));
      if (e && (e.w || e.q > BEACH || e.p.some((v, i) => i && v > 0.2))) return false;
      if (big && T.peaks.height(x + u, z + w) > 0.2) return false;
    }
    return true;
  }
  grow(i, j) {
    const { map } = this, P = map.prefabs, kinds = new Map(), towns = map.towns.filter((t) => { const { A, B } = PLANS[t.id]; return Math.abs((i + 0.5) * TILE - t.x) < A + TILE + 60 && Math.abs((j + 0.5) * TILE - t.z) < B + TILE + 60; });
    for (let n = 0; n < GRID * GRID; n++) {
      const h = (k) => hash(i * 4096 + n, j, k), x = i * TILE + ((n % GRID) + 0.5 + (h(3) - 0.5) * 0.8) * STEP, z = j * TILE + (Math.floor(n / GRID) + 0.5 + (h(4) - 0.5) * 0.8) * STEP, hill = !!map.terrain.mesa.at(x, z), f = Math.max(wood(x, z), hill ? 0.72 * ramp(0.34, 0.6, noise(x, z, 34, 12)) : 0), r = h(5), big = r < 0.018 + f * 0.6;      // lưng đồi hay có từng đám thông
      if (!big && r > 0.018 + f * 0.6 + 0.17 + 0.2 * noise(x, z, 26, 6)) continue;
      if ((big && openField(x, z)) || inXom(x, z, 8) || !this.soil(x, z, big, towns)) continue;
      const pine = ramp(0.35, 0.65, noise(x, z, 210, 7) + 0.6 * inside(x, z, BLACKMIST, 160) + 0.5 * ramp(-1200, -1700, z) + (hill ? 0.35 : 0)) > h(8);
      let id = big ? pick(pine ? PINES : BROAD, h(9)) : pick(f > 0.45 ? FLOOR : MEADOW, h(9));
      if (big && x > 1950 && h(11) < 0.14) id = `${E}tree_dead.png`;
      const pre = P.get(id);
      if (!pre?.inst) continue;
      if (!kinds.has(id)) kinds.set(id, []);
      kinds.get(id).push([x, z, 0.85 + h(10) * 0.4, n]);
    }
    const tile = { i, j, ims: [], ents: [] }, M = new THREE.Matrix4(), box = new THREE.Box3(), at = new THREE.Vector3(), one = new THREE.Vector3(), Q = new THREE.Quaternion();
    for (const [id, list] of kinds) {
      const pre = P.get(id), tex = id.slice(4), ims = pre.inst.map(({ g, src }) => {
        const m = new THREE.InstancedMesh(g, src.material, list.length);
        m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.matrixAutoUpdate = false;
        if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial;
        m.userData.node = { tex };
        return m;
      }), node = { tex };
      list.forEach(([x, z, k, n], q) => {
        M.compose(at.set(x, 0, z), Q, one.setScalar(k));
        box.copy(pre.box).applyMatrix4(M);
        ims.forEach((m, o) => { const L = pre.inst[o].M; m.setMatrixAt(q, L ? new THREE.Matrix4().multiplyMatrices(M, L) : M); });
        const ref = `${WILD}${i}|${j}|${n}`;
        tile.ents.push({ key: ref, ref, zone: '', nodes: [], cols: [], colIx: [], parts: ims.map((im) => ({ im, i: q, box: box.clone() })), box: box.clone(), at: at.clone(), sprite: node, wild: k });
      });
      for (const m of ims) { m.computeBoundingSphere(); this.group.add(m); tile.ims.push(m); }
    }
    this.tiles.set(`${i},${j}`, tile);
    P.join(tile.ents);
    map.sprout(tile);
  }
  drop(k) {
    const t = this.tiles.get(k);
    this.tiles.delete(k);
    this.map.prefabs.leave(t.ents);
    this.map.uproot(t);
    for (const m of t.ims) { this.group.remove(m); m.dispose(); }
  }
}

/** Tán rừng ở xa: một tấm phẳng, ảnh 8 m một điểm ghi độ dày của rừng, mỗi gốc cây là một đốm tròn. */
class Canopy {
  constructor(zone) {
    const S = 8, W = LAND.x1 - LAND.x0, H = LAND.z1 - LAND.z0;
    Object.assign(this, { S, w: Math.ceil(W / S), h: Math.ceil(H / S), eye: new THREE.Vector3(0, 0, SHOW) });
    this.data = new Uint8Array(this.w * this.h * 2);      // hai số mỗi ô: rừng hoang, và rừng kể cả cây có sẵn quanh làng (chỉ dùng cho bản đồ)
    this.whole = { value: 0 };
    const t = this.tex = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
    const m = { material: customLambert(
      { tWood: { value: t }, uBox: { value: new THREE.Vector4(LAND.x0, LAND.z0, this.w * S, this.h * S) }, uEye: { value: this.eye }, uWhole: this.whole },
      /* glsl */`
      vec2 p = vWpos.xz; if (dot(vBend.xy, vBend.xy) > 0.3 || (uWhole < 0.5 && distance(p, uEye.xy) < uEye.z)) discard;
      vec2 fs = texture2D(tWood, (p - uBox.xy) / uBox.zw).rg; float f = uWhole > 0.5 ? fs.g : fs.r; if (f < 0.02) discard;
      vec3 c = vec3(0.045, 0.085, 0.028); float a = 0.0, px = max(fwidth(p.x), fwidth(p.y)); vec2 g = floor(p / 5.0);
      for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
        vec2 q = g + vec2(i, j); float h = hsh(q);
        if (h > f * 0.85) continue;
        vec2 d = p - (q + 0.5 + (vec2(hsh(q + 9.1), hsh(q + 4.7)) - 0.5) * 0.7) * 5.0; float r = 1.7 + hsh(q + 2.3) * 1.3, e = 1.0 - smoothstep(r - 0.5 - px * 0.5, r + px * 0.5, length(d));
        if (e > a) { a = e; c = mix(vec3(0.030, 0.062, 0.022), vec3(0.075, 0.125, 0.035), clamp(0.5 - d.y / r * 0.5, 0.0, 1.0)) * (0.8 + 0.4 * hsh(q + 6.0)); }
      }
      float far = smoothstep(1.6, 4.0, px); a = mix(a, f * 0.62, far); c = mix(c, vec3(0.048, 0.088, 0.028), far);
      if (a < 0.02) discard;
      diffuseColor = vec4(c, a);`, { transparent: true }) };
    m.material.depthWrite = false; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -6;
    new Carpet(zone, [LAND.x0, LAND.z0, LAND.x1, LAND.z1], 0.06, m.material, { far: SHOW - 14, look: (q) => { q.renderOrder = -1.5; } });
  }
  /** Ghi lại rừng theo đất đai và các thành phố bây giờ. */
  draw({ terrain: T, towns, prefabs, objects }) {
    const { S, w, h, data } = this, base = this.base ??= Float32Array.from({ length: w * h }, (_, k) => { const x = LAND.x0 + ((k % w) + 0.5) * S, z = LAND.z0 + (Math.floor(k / w) + 0.5) * S; return inCore(x, z) ? 0 : wood(x, z); });
    for (let k = 0; k < base.length; k++) {
      let f = base[k];
      if (f > 0.02) {
        const x = LAND.x0 + ((k % w) + 0.5) * S, z = LAND.z0 + (Math.floor(k / w) + 0.5) * S;
        if (towns.some((t) => within(t, x, z))) f = 0;
        else for (const [u, v] of [[0, 0], [2, 2], [-2, 2], [2, -2], [-2, -2]]) { const e = T.get(Math.round((x + u) / CELL), Math.round((z + v) / CELL)); if (e && (e.w || e.p.some((q, i) => i && q > 0.3))) { f = 0; break; } }
      }
      data[k * 2] = data[k * 2 + 1] = Math.round(f * 255);
    }
    const grow = (x, z) => { const i = Math.floor((x - LAND.x0) / S), j = Math.floor((z - LAND.z0) / S), k = (j * w + i) * 2 + 1; if (i >= 0 && j >= 0 && i < w && j < h) data[k] = Math.min(255, data[k] + 110); };
    for (const e of prefabs.ents.values()) if (e.sprite && !e.wild && !e.off && TREE.test(e.sprite.tex ?? '')) grow(e.at.x, e.at.z);
    for (const o of objects) if (o.p.startsWith('spr:') && TREE.test(o.p)) grow(o.x, o.z);
    for (const s of T.peaks.list) { const r = s.r, i0 = Math.floor((s.x - r - LAND.x0) / S), i1 = (s.x + r - LAND.x0) / S, j0 = Math.floor((s.z - r - LAND.z0) / S), j1 = (s.z + r - LAND.z0) / S; for (let j = Math.max(0, j0); j <= j1 && j < h; j++) for (let i = Math.max(0, i0); i <= i1 && i < w; i++) if (s.h > 0) data[(j * w + i) * 2] = data[(j * w + i) * 2 + 1] = 0; }
    this.tex.needsUpdate = true;
  }
}
