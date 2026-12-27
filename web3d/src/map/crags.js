// Đồ bám trên vách đồi và vách cao nguyên: dây leo, rễ cây, rêu rủ từ mép; đá nhô, cây thông lùn, nấm, tổ chim, tinh thể, hang nhỏ mọc ra từ mặt vách.
// Như lớp hoa cỏ (flora.js): không ghi vào bản đồ, mỗi ô 24 m tự mọc theo hình vách đang có, lần nào cũng y như nhau; đắp, xoá đồi hay sửa cao độ thì mọc lại theo.
// Hình ở assets/hd2d/cliff.png (tools/gen_cliff.py): hàng trên rủ xuống, hàng dưới mọc từ vách.
import * as THREE from 'three';
import { night } from '../city/batch.js';
import { shared, tex } from '../materials.js';
import { relief } from './relief.js';
import { TIER } from './mesa.js';
import { wood } from './wild.js';

const WIDE = 64 / 37, TALL = 96 / 37, CRYSTAL = 13, DEN = 15;
const pick = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];
/** Trong rừng nhiều rêu, rễ, dương xỉ; ngoài đồng nhiều hoa. */
const HANG = { wood: [0, 0, 1, 2, 2, 4, 5, 5, 6, 6], field: [0, 1, 2, 3, 3, 4, 6, 7, 7] };
const LEDGE = { wood: [8, 9, 9, 12, 12, 14, 14, 14], field: [8, 9, 9, 10, 10, 10, 14] };
/** Mã hình trong flora.png mọc sát chân vách và trên mép. */
const FOOT = { wood: [25, 24, 16, 19, 16, 26, 28, 21, 18, 39], field: [24, 25, 37, 26, 51, 52, 53, 4, 19, 27] };
const RIM = { wood: [16, 19, 4, 1, 22, 17], field: [1, 5, 52, 53, 51, 40, 43, 15] };

/** Vách của cao nguyên ở (x, z): đi lên, đi xuống tìm mép và chân. null: không phải vách, quá thấp hoặc quay lưng về máy quay. */
function wall(x, z) {
  const r = 0.4, gx = relief.h(x + r, z) - relief.h(x - r, z), gz = relief.h(x, z + r) - relief.h(x, z - r), g = Math.hypot(gx, gz);
  if (g < 2 * r * 1.3) return null;
  const nx = -gx / g, nz = -gz / g;
  if (nz < 0.1 || relief.cuts.some((c) => x > c.box[0] - 1 && x < c.box[2] + 1 && z > c.box[1] - 1 && z < c.box[3] + 1)) return null;
  const edge = (s) => { let y = relief.h(x, z), t = 0; for (; t < 5; t += 0.25) { const q = relief.h(x + nx * s * (t + 0.25), z + nz * s * (t + 0.25)); if (Math.abs(q - y) < 0.16) break; y = q; } return { t: t * s, y }; };
  const top = edge(-1), foot = edge(1);
  return top.y - foot.y < 1.6 ? null : { nx, nz, top, foot, x, z };
}

export class Crags {
  constructor(map, eye) { this.map = map; this.eye = eye; this.geo = new THREE.PlaneGeometry(1, 1); tex('hd2d/cliff.png'); }
  get mat() {
    if (this._mat) return this._mat;
    const m = this._mat = new THREE.MeshLambertMaterial({ map: tex('hd2d/cliff.png'), alphaTest: 0.5, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: shared.uTime, uNight: night.uNight, uEye: { value: this.eye } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; uniform float uTime; uniform vec2 uEye; varying float vGlow;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((mod(cell.x, 8.0) + uv.x) / 8.0, (1.0 - floor(cell.x / 8.0) + uv.y * cell.y) / 2.0);')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 0.0, 1.0);')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 0.4, 1.0, 0.0)).xyz);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
          transformed *= 1.0 - smoothstep(66.0, 78.0, distance(root, uEye));
          transformed.x += step(cell.x, 7.5) * (1.0 - uv.y) * (1.0 - uv.y) * 0.05 * sin(uTime * 1.6 - root.x * 0.4);
          vGlow = cell.x == ${CRYSTAL.toFixed(1)} ? 1.0 : 0.0;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * (0.15 + 1.3 * uNight);');
    };
    return m;
  }

  /**
   * Mọc cho ô (i, j) rộng size. rnd(n, k): số ngẫu nhiên của ô; free(x, z): chỗ cỏ trống, trồng được.
   * Trả về { mesh, up }: up là hoa cỏ, đá ở chân và mép vách để flora.js vẽ chung.
   */
  grow(i, j, size, rnd, free) {
    const out = [], up = [], x0 = i * size, z0 = j * size, mine = (x, z) => x >= x0 && x < x0 + size && z >= z0 && z < z0 + size;
    const plant = (list, x, y, z, a, b) => { if (free(x, z)) up.push([pick(list, a), x, y, z, 0.8 + b * 0.5, b, a]); };
    // vách của đồi đắp: cao một tầng, đi dọc viền
    let n = 0;
    for (const e of this.map.terrain.mesa.edges(x0 - 1, z0 - 1, x0 + size + 1, z0 + size + 1)) {
      if (e.x < x0 - 1 || e.x > x0 + size + 1 || e.z < z0 - 1 || e.z > z0 + size + 1) continue;
      n++;
      if (!mine(e.x, e.z)) continue;
      const q = 5000 + Math.round(e.x * 7) * 31 + Math.round(e.z * 7) * 17 + Math.round(e.y * 5), a = rnd(q, 1), b = rnd(q, 2), c = rnd(q, 3), kind = wood(e.x, e.z) > 0.4 ? 'wood' : 'field';
      const lush = 0.5 + 0.5 * Math.sin(e.x * 0.31 + 1.3 * Math.sin(e.z * 0.23)) * Math.sin(e.z * 0.27 + e.y);      // dây leo mọc thành đám
      if (rnd(q, 5) < 0.06 + 0.22 * lush) plant(FOOT[kind], e.x + e.nx * (0.45 + 0.5 * c), e.y, e.z + e.nz * (0.45 + 0.5 * c), b, c);
      if (rnd(q, 6) < 0.1) plant(RIM[kind], e.x - e.nx * (0.3 + 0.5 * b), e.y + TIER, e.z - e.nz * (0.3 + 0.5 * b), c, b);
      if (e.nz < -0.1) continue;
      if (a < 0.05 + 0.24 * lush) { const l = 0.8 + 0.55 * b; out.push({ id: pick(HANG[kind], c), x: e.x + e.nx * 0.24, y: e.y + TIER - 0.03 - l / 2, z: e.z + e.nz * 0.24, nx: e.nx, nz: e.nz, l, crop: Math.min(1, l / TALL + 0.3), w: 0.72 + 0.3 * c, tilt: 0 }); }
      else if (a > 0.9 && a < 0.935) { const l = TALL / 2; out.push({ id: pick(LEDGE[kind], c), x: e.x + e.nx * 0.2, y: e.y + 0.02 + 0.35 * b + (l * 0.8) / 2, z: e.z + e.nz * 0.2, nx: e.nx, nz: e.nz, l: l * 0.8, crop: 0.5, w: 0.8, tilt: 0 }); }
      else if (a > 0.9975 && e.first) out.push({ id: c < 0.5 ? DEN : c < 0.8 ? 11 : CRYSTAL, x: e.x + e.nx * 0.24, y: e.y + (TALL / 2) * 0.45, z: e.z + e.nz * 0.24, nx: e.nx, nz: e.nz, l: (TALL / 2) * 0.9, crop: 0.5, w: 0.9, tilt: 0 });
    }
    // vách cao nguyên: đất nâng lên lúc vẽ, nên y ở đây là 0 và chỗ đứng (x, z) quyết định độ cao trên vách
    if (relief.on && relief.rough(x0, z0, size) === 2) {
      const N = 22, step = size / N;
      for (let k = 0; k < N * N; k++) {
        const x = x0 + ((k % N) + rnd(9000 + k, 1)) * step, z = z0 + (Math.floor(k / N) + rnd(9000 + k, 2)) * step, w = wall(x, z);
        if (!w) continue;
        const a = rnd(9000 + k, 3), b = rnd(9000 + k, 4), c = rnd(9000 + k, 5), H = w.top.y - w.foot.y, kind = wood(x, z) > 0.4 ? 'wood' : 'field', at = (t) => [x + w.nx * t, z + w.nz * t];
        /** Chỗ trên mặt vách cao y mét. */
        const seek = (y) => { let t = w.top.t; for (; t < w.foot.t; t += 0.08) if (relief.h(...at(t)) <= y) break; return t; };
        if (a < 0.3) { const [u, v] = at(w.foot.t + 0.5 + 0.7 * b); plant(FOOT[kind], u, 0, v, c, b); } else if (a < 0.42) { const [u, v] = at(w.top.t - 0.35 - 0.6 * b); plant(RIM[kind], u, 0, v, c, b); }
        const d = rnd(9000 + k, 6);
        if (d < 0.42) {
          const l = Math.min(TALL * (0.75 + 0.45 * b), H * 0.9), t0 = seek(w.top.y - 0.05), t1 = seek(w.top.y - l), t = seek(w.top.y - l / 2), [u, v] = at(t + 0.16);
          out.push({ id: pick(HANG[kind], c), x: u, y: (w.top.y - l / 2) - relief.h(u, v), z: v, nx: w.nx, nz: w.nz, l: Math.hypot(l, t1 - t0), crop: 1, w: 0.95 + 0.4 * b, tilt: Math.atan2(t1 - t0, l) });
        } else if (d < 0.56) {
          const rare = rnd(9000 + k, 7) < 0.07, id = rare ? pick([11, CRYSTAL, DEN], c) : pick(LEDGE[kind], c), s = 0.85 + 0.4 * b, l = (TALL / 2) * s, y = w.foot.y + (id === DEN ? 0 : H * (0.12 + 0.6 * b)), [u, v] = at(seek(y + l * 0.3) + 0.1);
          out.push({ id, x: u, y: y + l / 2 - relief.h(u, v), z: v, nx: w.nx, nz: w.nz, l, crop: 0.5, w: s, tilt: 0.12 });
        }
      }
    }
    return { up, mesh: out.length ? this.mesh(out, rnd) : null };
  }

  mesh(list, rnd) {
    const g = new THREE.InstancedBufferGeometry(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Color();
    g.index = this.geo.index; for (const [a, v] of Object.entries(this.geo.attributes)) g.setAttribute(a, v);
    // vách thấp chỉ hiện khúc đuôi của hình, để đầu dây nào cũng tua ra chứ không bị cắt ngang
    g.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((q) => [q.id, q.crop])), 2));
    const m = new THREE.InstancedMesh(g, this.mat, list.length);
    list.forEach((q, n) => {
      E.set(-q.tilt, Math.atan2(q.nx, q.nz), 0); Q.setFromEuler(E);
      m.setMatrixAt(n, M.compose(at.set(q.x, q.y, q.z), Q, size.set(WIDE * q.w * (rnd(n, 8) < 0.5 ? -1 : 1), q.l, 1)));
      m.setColorAt(n, c.setScalar(0.88 + 0.2 * rnd(n, 9)));
    });
    m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'crags';
    m.computeBoundingSphere();
    return m;
  }
}
