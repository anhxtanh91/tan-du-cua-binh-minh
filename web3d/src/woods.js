// Rừng Dawnlight (chuyển từ scripts/hd2d/woods_big.gd): đường mòn sỏi rẽ nhánh, khe suối sâu nhiều tầng vách,
// cầu gỗ ở chỗ đường vượt suối, thác nước phía Bắc, đồi cỏ nhiều tầng, rừng thông dày.
import * as THREE from 'three';
import {
  v2, sub, add, mul, dot, cross, norm, dist, smooth, distToLine, segCross, pointInPolygon, LineIndex,
  ribbonGeometry, MeshBuilder, rng, smoothstep,
} from './geom.js';
import { tex, srgb, groundMat, trailMat, waterMat, lambertOcc, SpriteBatch, shared } from './materials.js';
import { blob, terrace, wallMaterial } from './terrain.js';

export const RECT = { x0: -57, z0: -36, x1: 57, z1: 36 };
const P = (a) => a.map(([x, y]) => v2(x, y));

export const ANCHORS = {
  village_spawn: v2(55.6, 4.0), wagon_spawn: v2(41.0, -34.4), cliff_spawn: v2(-9.0, -34.4),
  grove_spawn: v2(-55.6, -8.0), well_spawn: v2(-3.0, 34.4), den_spawn: v2(-20.0, 34.4),
  hub: v2(-9, 2), relic: v2(-13.6, -2.6), ruin: v2(-14.4, -6.0), deer: v2(24, -5.6), herb: v2(-19, 6), chest: v2(-30, -10.6),
  bee_oak: v2(-34, -9),
};
const EXITS = ['village_spawn', 'wagon_spawn', 'cliff_spawn', 'grove_spawn', 'well_spawn', 'den_spawn'];

const PATHS = {
  main: P([[58, 4], [51, 4], [46, 6.3], [41, 4.8], [38, 0.4], [32, -2], [24, -1.2], [16, 1.2], [10, 2.6], [3, 4.2], [-4, 3.2], [-9, 2]]),
  wagon: P([[32, -2], [31, -7], [34, -11], [39, -14], [38, -19], [36, -23], [40, -28], [41, -35.4]]),
  cliff: P([[-9, 2], [-11, -7], [-6, -15], [-8, -24], [-9, -35.4]]),
  grove: P([[-9, 2], [-18, 0], [-27, -5], [-33, -4], [-38, -1], [-43, -3], [-47, -8], [-51, -9], [-59, -8]]),
  south: P([[-9, 2], [-6.8, 7], [-3, 12], [-3, 16], [-3, 22], [-3, 26], [-3, 38]]),
  den: P([[-3, 25], [-7.5, 27.5], [-17.5, 30], [-20, 34], [-20, 38]]),
};
const PATH_W = { main: 2.8, wagon: 2.2, cliff: 2.2, grove: 2.3, south: 2.2, den: 2.0 };

const STREAM = P([[15, -50], [15, -44], [15, -36], [18.5, -30], [13, -24], [9, -19], [13.5, -13], [12, -7], [7.5, -3.5], [9.5, 3],
  [6.5, 8], [7.5, 12], [1, 17.5], [-8, 21], [-18, 21], [-24, 22.5], [-32, 21], [-40, 23], [-48, 24], [-57, 31], [-66, 32]]);

export const WATER_Y = -3.1;
const RAVINE_TIERS = [[2.7, -2.05], [3.6, -1.02], [4.45, 0.0]];
export const RAVINE_R = 5.05;
const LIP = 4.48;

const HILLS = [
  [50, -26, 8, 6, 1.4, 1], [47, -6, 7, 5, 0.92, 1], [28, -22, 6, 5, 1.05, 1],
  [-20, -29, 10, 6, 1.75, 1], [-31, -22, 7, 6, 1.1, 1], [-48, -16, 7, 5, 1.2, 1],
  [-51, 4, 6, 5, 1.2, 1], [34, 21, 8, 6, 1.0, 1], [46, 28, 8, 5, 0.82, 1],
  [47, -15, 9, 8, 2.2, 2], [22, -15, 9, 8, 1.8, 2], [24, 12, 9, 6, 1.4, 1],
  [42, 14, 10, 7, 1.6, 2], [-22, -17, 9, 8, 2.0, 2], [-38, -20, 11, 9, 2.4, 2],
  [-40, 12, 10, 8, 1.6, 2], [0, -27, 8, 7, 2.6, 2], [28, -29, 10, 6, 2.0, 2],
  [-26, 7, 6, 4.6, 1.2, 1], [52, 22, 7, 6, 1.0, 1], [16, 24, 8, 5, 0.9, 1],
  [-48, -24, 8, 7, 2.4, 2],
];

const inRect = (p, g = 0) => p.x > RECT.x0 + g && p.x < RECT.x1 - g && p.y > RECT.z0 + g && p.y < RECT.z1 - g;

// ------------------------------------------------------------------ dựng
export function buildWoods(scene) {
  const group = new THREE.Group();
  group.name = 'woods';
  scene.add(group);
  const sprites = new SpriteBatch(group);
  const R = rng(2031);

  const lines = {};
  for (const k in PATHS) lines[k] = smooth(PATHS[k], 0.55);
  const stream = smooth(STREAM, 0.8);
  const sIdx = new LineIndex(stream, 4);
  const sDist = (p) => sIdx.dist(p, 12);
  const lIdx = {};
  for (const k in lines) lIdx[k] = new LineIndex(lines[k], 4);

  const rim = ravineRim(stream);
  buildGround(group, stream, rim);
  buildRavine(group, stream);

  const bridges = findBridges(lines, stream);
  let yi = 0;
  for (const k in lines) {
    const mat = trailMat(PATH_W[k]);
    for (const piece0 of splitAtRavine(lines[k], sDist)) {
      const piece = snapToBridges(piece0, bridges);
      if (piece.length < 2) continue;
      const m = new THREE.Mesh(ribbonGeometry(piece, PATH_W[k], 0.018 + 0.003 * yi), mat);
      m.receiveShadow = true;
      m.renderOrder = 1;
      group.add(m);
    }
    yi++;
  }
  for (const br of bridges) buildBridge(group, sprites, br);
  const falls = buildWaterfall(group, sprites);

  // đồi cỏ nhiều tầng (chỉ đặt nếu không đè lên đường hay suối)
  const feet = [...falls];
  const hills = [];
  for (const hd of HILLS) {
    const c = v2(hd[0], hd[1]);
    const rad = Math.max(hd[2], hd[3]) * 0.5 + 1.6;
    let ok = distToLine(c, stream) > rad + RAVINE_R + 0.6;
    for (const k in lines) if (distToLine(c, lines[k]) < rad + 1.2) ok = false;
    if (!ok) continue;
    hills.push(hd);
    terrace(group, sprites, c.x, 0, c.y, hd[2], hd[3], hd[4] * 1.3, 900 + hills.length * 17, hd[5] + 1, true, 22, feet);
  }
  const frame = buildFrame(group, sprites, feet);

  // rừng thông dày giữa các nhánh đường
  const keep = [[ANCHORS.hub, 7], [ANCHORS.deer, 4], [ANCHORS.ruin, 4.5], [ANCHORS.relic, 3], [ANCHORS.herb, 3.4], [ANCHORS.chest, 3]];
  for (const k of EXITS) keep.push([ANCHORS[k], 5]);
  for (const br of bridges) keep.push([br.pos, 5]);
  const free = (p, pathD, streamD, clear) => {
    if (!inRect(p, 2.5)) return false;
    for (const k in lines) if (lIdx[k].dist(p, 8) < pathD + PATH_W[k] * 0.5 - 1) return false;
    if (sDist(p) < streamD) return false;
    for (const h of hills) {
      const dx = (p.x - h[0]) / (h[2] * 0.5 + 0.8), dz = (p.y - h[1]) / (h[3] * 0.5 + 0.8);
      if (dx * dx + dz * dz < 1) return false;
    }
    for (const [c, r] of clear) if (dist(p, c) < r) return false;
    return true;
  };
  for (let gx = RECT.x0 + 1.5; gx < RECT.x1 - 1; gx += 3.1) {
    for (let gz = RECT.z0 + 1.5; gz < RECT.z1 - 1; gz += 3.1) {
      const p = v2(gx + R.range(-1.3, 1.3), gz + R.range(-1.3, 1.3));
      if (!free(p, 3, RAVINE_R + 1.6, keep)) continue;
      if (p.y > 21) {
        // dải phía Nam sát camera: chỉ bụi thấp, không cây cao che màn hình
        if (p.x > 4 && p.y < 30.5 && R.f() < 0.46) sprites.add(`hd2d/octo/pine_${R.int(0, 3)}.png`, p.x, 0, p.y, R.range(0.015, 0.022), { foot: 2 });
        else if (R.f() < 0.68) sprites.add(R.f() < 0.6 ? 'env/bush.png' : 'env/fern.png', p.x, 0, p.y, R.range(0.032, 0.042));
        continue;
      }
      if (R.f() < 0.78) sprites.add(`hd2d/octo/pine_${R.int(0, 3)}.png`, p.x, 0, p.y, R.range(0.021, 0.03), { foot: 2 });
      else if (R.f() < 0.6) sprites.add('env/bush.png', p.x, 0, p.y, R.range(0.03, 0.04));
    }
  }
  // cỏ, hoa dại dọc mép đường; đá và dương xỉ ven suối
  for (const k in lines) {
    const ln = lines[k];
    for (let i = 0; i < ln.length - 1; i += R.int(4, 7)) {
      const a = ln[i], b = ln[i + 1];
      const d = norm(sub(b, a));
      const n = v2(-d.y, d.x);
      const side = R.f() < 0.5 ? 1 : -1;
      const q = add(a, mul(n, side * (PATH_W[k] * 0.5 + R.range(0.5, 1.6))));
      if (sDist(q) > RAVINE_R + 0.5 && inRect(q, 0.5)) {
        if (R.f() < 0.75) sprites.add('hd2d/octo/grass_clump.png', q.x, 0, q.y, R.range(0.022, 0.03), { foot: 1, shadow: false });
        else sprites.add('env/flower.png', q.x, 0, q.y, 0.03, { shadow: false });
      }
    }
  }
  for (let si = 2; si < stream.length - 1; si += R.int(3, 6)) {
    const a = stream[si], b = stream[si + 1];
    const d = norm(sub(b, a));
    const n = v2(-d.y, d.x);
    const side = R.f() < 0.5 ? 1 : -1;
    const q = add(a, mul(n, side * R.range(RAVINE_R + 0.3, RAVINE_R + 1.2)));
    const nearBridge = bridges.some((br) => dist(q, br.pos) < 7.5);
    if (!nearBridge && inRect(q) && sDist(q) > RAVINE_R + 0.2) {
      const t = ['env/rock.png', 'env/rock2.png', 'env/fern.png', 'env/stone.png'][R.int(0, 3)];
      sprites.add(t, q.x, 0, q.y, R.range(0.03, 0.045));
    }
    if (R.f() < 0.35 && !nearBridge) {
      const q3 = add(a, mul(n, R.range(-1.8, 1.8)));
      sprites.add(R.f() < 0.5 ? 'env/rock2.png' : 'env/stone.png', q3.x, WATER_Y - 0.12, q3.y, R.range(0.03, 0.04), { shadow: false });
    }
  }
  for (let i = 0; i < 70; i++) {
    const p = v2(R.range(RECT.x0 + 2, RECT.x1 - 2), R.range(RECT.z0 + 2, RECT.z1 - 2));
    if (free(p, 1.8, RAVINE_R + 0.6, [])) sprites.add('hd2d/octo/grass_clump.png', p.x, 0, p.y, R.range(0.022, 0.03), { foot: 1, shadow: false });
  }
  for (const sp of [v2(33.6, 1.6), v2(-5.6, -1.6), v2(-5.6, 29.6)]) {
    if (sDist(sp) < RAVINE_R + 1) continue;
    sprites.add('env/sign.png', sp.x, 0, sp.y, 0.03, { foot: 1 });
  }
  // tháp canh đổ nát và xác lính tuần tra ở khoảng rừng trung tâm
  sprites.add('hd2d/octo/tower_ruin.png', ANCHORS.ruin.x, 0, ANCHORS.ruin.y, 0.019, { foot: 4 });
  sprites.add('hd2d/octo/patrol_corpse.png', ANCHORS.relic.x, 0, ANCHORS.relic.y, 0.017, { foot: 6, shadow: false });

  // tia nắng xiên và sương
  const shafts = [];
  for (const s of [[-12, 4, -4], [6, 4.4, -6], [28, 4, -6], [-30, 4, -9], [-4, 4, 14]]) shafts.push(sunShaft(group, s, 2.6, 10, 0.15));
  for (const br of bridges) {
    shafts.push(sunShaft(group, [br.pos.x - 1.4, 3.9, br.pos.y - 1.0], 3.5, 10, 0.23));
    shafts.push(sunShaft(group, [br.pos.x + 0.9, 3.8, br.pos.y - 1.2], 1.05, 9, 0.12));
  }
  buildMist(group, stream);

  // bỏ cây cao đứng ngay phía Nam (giữa camera và) các điểm vào rừng, và cây/cỏ mọc xuyên khối đất cao hơn
  const spots = [ANCHORS.bee_oak, ...EXITS.map((k) => ANCHORS[k])];
  for (const [path, g] of sprites.groups) {
    const tall = path.includes('pine_');
    g.items = g.items.filter((it) => {
      if (tall) for (const a of spots) { const dz = it.z - a.y; if (dz > -1 && dz < 10 && Math.abs(it.x - a.x) < 4.5) return false; }
      for (const f of feet) {
        if (f.top <= it.y + 0.2) continue;
        const dx = (it.x - f.cx) / (f.rx + 0.15), dz = (it.z - f.cz) / (f.rz + 0.15);
        if (dx * dx + dz * dz < 1) return false;
      }
      return true;
    });
  }
  sprites.build();

  return {
    group, stream, bridges, feet, shafts, frame,
    world: makeWorld(stream, sIdx, bridges, feet),
  };
}

// ------------------------------------------------------------------ mặt đất
function ravineRim(stream) {
  // mép khe thật: viền ngoài cùng của vách tầng trên, ghép hai bờ thành một đa giác
  const nrms = streamNormals(stream);
  const left = [], right = [];
  let arc = 0;
  for (let i = 0; i < stream.length; i++) {
    if (i > 0) arc += dist(stream[i], stream[i - 1]);
    const r1 = RAVINE_TIERS[2][0] + wob(arc, 1, 2) - 0.26;
    const r2 = RAVINE_TIERS[2][0] + wob(arc, -1, 2) - 0.26;
    left.push(add(stream[i], mul(nrms[i], r1)));
    right.push(add(stream[i], mul(nrms[i], -r2)));
  }
  return left.concat(right.reverse());
}

function buildGround(group, stream, rim) {
  const x0 = RECT.x0 - 14, x1 = RECT.x1 + 14, z0 = RECT.z0 - 22, z1 = RECT.z1 + 12;
  const nx = x1 - x0, nz = z1 - z0;
  const hts = new Float32Array((nx + 1) * (nz + 1));
  for (let i = 0; i < stream.length - 1; i++) {
    const a = stream[i], b = stream[i + 1];
    const ab = sub(b, a);
    const inv = 1 / Math.max(dot(ab, ab), 1e-6);
    const left = Math.max(0, Math.floor(Math.min(a.x, b.x) - RAVINE_R - x0)), right = Math.min(nx, Math.ceil(Math.max(a.x, b.x) + RAVINE_R - x0));
    const top = Math.max(0, Math.floor(Math.min(a.y, b.y) - RAVINE_R - z0)), bottom = Math.min(nz, Math.ceil(Math.max(a.y, b.y) + RAVINE_R - z0));
    for (let iz = top; iz <= bottom; iz++) for (let ix = left; ix <= right; ix++) {
      const p = v2(x0 + ix, z0 + iz);
      const v = sub(p, a);
      const t = Math.min(1, Math.max(0, dot(v, ab) * inv));
      const d = Math.hypot(v.x - ab.x * t, v.y - ab.y * t);
      let depth = 1 - smoothstep(4.0, RAVINE_R - 0.05, d);
      // ngoài mép khe thật thì mặt đất chỉ hạ 3 cm (không lộ lỗ thủng thấy nước qua cỏ)
      if (depth > 0 && !pointInPolygon(p, rim)) depth = 0.007;
      const k = iz * (nx + 1) + ix;
      hts[k] = Math.min(hts[k], -4.3 * depth);
    }
  }
  const pos = [], idx = [];
  for (let iz = -1; iz <= nz + 1; iz++) for (let ix = -1; ix <= nx + 1; ix++) {
    const x = ix < 0 ? -110 : ix > nx ? 145 : x0 + ix;
    const z = iz < 0 ? -84 : iz > nz ? 82 : z0 + iz;
    const y = ix >= 0 && ix <= nx && iz >= 0 && iz <= nz ? hts[iz * (nx + 1) + ix] : 0;
    pos.push(x, y, z);
  }
  const stride = nx + 3;
  for (let iz = 0; iz < nz + 2; iz++) for (let ix = 0; ix < nx + 2; ix++) {
    const a = iz * stride + ix;
    idx.push(a, a + stride, a + stride + 1, a, a + stride + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, groundMat(false));
  m.receiveShadow = true;
  m.name = 'ground';
  group.add(m);
}

// ------------------------------------------------------------------ khe suối
function wob(s, side, tier) {
  const ph = tier * 1.7 + (side > 0 ? 0 : 3.1);
  return 0.22 * Math.sin(s * 0.55 + ph) + 0.12 * Math.sin(s * 1.37 + ph * 2.3) + 0.06 * Math.sin(s * 3.1 + ph * 0.7);
}

function streamNormals(stream) {
  const n = stream.length;
  return stream.map((_, i) => {
    const d = norm(sub(stream[Math.min(i + 9, n - 1)], stream[Math.max(i - 9, 0)]));
    return v2(-d.y, d.x);
  });
}

function buildRavine(group, stream) {
  const n = stream.length;
  const arc = [0];
  for (let i = 1; i < n; i++) arc.push(arc[i - 1] + dist(stream[i], stream[i - 1]));
  const nrms = streamNormals(stream);
  const walls = new MeshBuilder(), tops = new MeshBuilder(), lips = new MeshBuilder();
  const V = (p, y) => new THREE.Vector3(p.x, y, p.y);
  const UP = new THREE.Vector3(0, 1, 0);
  const T = (x, y) => ({ x, y });
  const nt = RAVINE_TIERS.length;
  for (const side of [1, -1]) {
    for (let i = 0; i < n - 1; i++) {
      const pts = [i, i + 1].map((k) => ({ c: stream[k], nv: mul(nrms[k], side), rs: RAVINE_TIERS.map((t, ti) => t[0] + wob(arc[k], side, ti)) }));
      for (let t = 0; t < nt; t++) {
        const yLo = t === 0 ? WATER_Y - 0.6 : RAVINE_TIERS[t - 1][1];
        const yHi = RAVINE_TIERS[t][1];
        const [A, Bp] = pts;
        const r0 = A.rs[t], r1 = Bp.rs[t];
        const w0 = add(A.c, mul(A.nv, r0)), w1 = add(Bp.c, mul(Bp.nv, r1));
        const inward = new THREE.Vector3(-A.nv.x, 0, -A.nv.y);
        const wn = inward.clone().multiplyScalar(0.62).add(new THREE.Vector3(0, 0.45, 0.35)).normalize();
        const wm0 = add(A.c, mul(A.nv, r0 - 0.18)), wm1 = add(Bp.c, mul(Bp.nv, r1 - 0.18));
        const ym = (yLo + yHi) * 0.5;
        const u0 = arc[i] / 2.6, u1 = arc[i + 1] / 2.6;
        const vv = (y) => y / 2.6;
        walls.quad(V(w0, yHi), V(w1, yHi), V(wm1, ym), V(wm0, ym), inward, wn, T(u0, vv(yHi)), T(u1, vv(yHi)), T(u1, vv(ym)), T(u0, vv(ym)));
        walls.quad(V(wm0, ym), V(wm1, ym), V(w1, yLo), V(w0, yLo), inward, wn, T(u0, vv(ym)), T(u1, vv(ym)), T(u1, vv(yLo)), T(u0, vv(yLo)));
        const ro0 = t + 1 < nt ? A.rs[t + 1] : RAVINE_R + 3.2, ro1 = t + 1 < nt ? Bp.rs[t + 1] : RAVINE_R + 3.2;
        const o0 = add(A.c, mul(A.nv, ro0)), o1 = add(Bp.c, mul(Bp.nv, ro1));
        const ty = yHi + (t === nt - 1 ? 0.018 : 0);
        const outerY = t === nt - 1 ? -0.005 : ty;
        const ov = 0.26;
        const ii0 = add(A.c, mul(A.nv, r0 - ov + 0.08)), ii1 = add(Bp.c, mul(Bp.nv, r1 - ov + 0.08));
        tops.quad(V(ii0, ty), V(ii1, ty), V(o1, outerY), V(o0, outerY), UP, UP);
        const e0 = add(A.c, mul(A.nv, r0 - ov)), e1 = add(Bp.c, mul(Bp.nv, r1 - ov));
        const rn = inward.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, 0.8, 0.25)).normalize();
        tops.quad(V(e0, ty - 0.1), V(e1, ty - 0.1), V(ii1, ty), V(ii0, ty), UP, rn);
        const f0 = add(A.c, mul(A.nv, r0 - ov + 0.04)), f1 = add(Bp.c, mul(Bp.nv, r1 - ov + 0.04));
        tops.quad(V(f0, ty - 0.24), V(f1, ty - 0.24), V(e1, ty - 0.1), V(e0, ty - 0.1), inward, inward.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.4, 0.3)).normalize());
        tops.quad(V(f0, ty - 0.24), V(f1, ty - 0.24), V(w1, yHi - 0.28), V(w0, yHi - 0.28), inward, rn);
        const l0 = add(A.c, mul(A.nv, r0 - ov + 0.06)), l1 = add(Bp.c, mul(Bp.nv, r1 - ov + 0.06));
        lips.quad(V(l0, ty - 0.18), V(l1, ty - 0.18), V(l1, ty - 0.6), V(l0, ty - 0.6), inward, UP, T(u0 * 0.9, 1), T(u1 * 0.9, 1), T(u1 * 0.9, 0), T(u0 * 0.9, 0));
      }
    }
  }
  const wall = new THREE.Mesh(walls.geometry(), wallMaterial());
  wall.receiveShadow = true;
  group.add(wall);
  const top = new THREE.Mesh(tops.geometry(), groundMat(true));
  top.receiveShadow = true;
  group.add(top);
  const lip = new THREE.Mesh(lips.geometry(), lambertOcc({ map: tex('hd2d/octo/grass_lip.png', true), alphaTest: 0.5, side: THREE.DoubleSide }));
  group.add(lip);
  const bed = new THREE.Mesh(ribbonGeometry(stream, 6.2, WATER_Y - 0.7), new THREE.MeshBasicMaterial({ color: srgb(0.10, 0.16, 0.16) }));
  group.add(bed);
  const water = new THREE.Mesh(ribbonGeometry(stream, 5.7, WATER_Y), waterMat());
  water.name = 'stream';
  group.add(water);
}

function buildMist(group, stream) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.SpriteMaterial({ map: t, color: srgb(0.92, 0.96, 1.0), opacity: 0.22, depthWrite: false, transparent: true });
  for (let k = 3; k < stream.length - 1; k += 9) {
    const s = new THREE.Sprite(m);
    s.scale.set(7, 3.2, 1);
    s.position.set(stream[k].x, WATER_Y + 1.1, stream[k].y);
    group.add(s);
  }
}

// ------------------------------------------------------------------ cầu
function findBridges(lines, stream) {
  const out = [];
  for (const k in lines) {
    const ln = lines[k];
    for (let i = 0; i < ln.length - 1; i++) for (let j = 0; j < stream.length - 1; j++) {
      const hit = segCross(ln[i], ln[i + 1], stream[j], stream[j + 1]);
      if (!hit || out.some((o) => dist(o.pos, hit) < 3)) continue;
      const pd = norm(sub(ln[i + 1], ln[i]));
      const ext = [0, 0];
      for (let e = 0; e < 2; e++) {
        const sg = e === 0 ? 1 : -1;
        let t = 0, outside = 0;
        while (t < 12) {
          t += 0.1;
          if (distToLine(add(hit, mul(pd, sg * t)), stream) > RAVINE_R + 0.15) { outside += 0.1; if (outside >= 0.6) break; } else outside = 0;
        }
        ext[e] = t - outside + 0.7;
      }
      out.push({ pos: add(hit, mul(pd, (ext[0] - ext[1]) * 0.5)), dir: pd, path: k, len: ext[0] + ext[1] });
    }
  }
  return out;
}

function splitAtRavine(line, sDist) {
  const pieces = [];
  let cur = [];
  for (const p of line) {
    if (sDist(p) < RAVINE_R - 0.2) { if (cur.length > 1) pieces.push(cur); cur = []; } else cur.push(p);
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}

function snapToBridges(piece, bridges) {
  let pts = piece.slice();
  for (const end of [0, 1]) {
    if (pts.length < 2) break;
    const tip = end === 0 ? pts[0] : pts[pts.length - 1];
    for (const br of bridges) for (const sg of [1, -1]) {
      const bend = add(br.pos, mul(br.dir, br.len * 0.5 * sg));
      if (dist(tip, bend) > 4) continue;
      const outward = mul(br.dir, sg);
      const keep = pts.filter((q) => dist(q, bend) > 2.6 && dot(sub(q, bend), outward) > 0);
      pts = end === 0 ? [sub(bend, mul(outward, 0.3)), add(bend, mul(outward, 2)), ...keep] : [...keep, add(bend, mul(outward, 2)), sub(bend, mul(outward, 0.3))];
    }
  }
  return pts;
}

let barkMat, ropeMat, plankMats;
function bridgeMats() {
  if (barkMat) return;
  const bark = tex('hd2d/octo/log_bark.png', true);
  barkMat = new THREE.MeshLambertMaterial({ map: bark, color: srgb(0.82, 0.74, 0.66) });
  ropeMat = new THREE.MeshLambertMaterial({ map: tex('hd2d/bridge/rope.png', true) });
  plankMats = [0, 1, 2, 3].map((i) => new THREE.MeshLambertMaterial({ map: tex(`hd2d/bridge/plank_${i}.png`) }));
}

function logMesh(root, a, b, r) {
  const L = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r * 1.08, L, 7, 1, false);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * L / 1.2);
  const m = new THREE.Mesh(g, barkMat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  root.add(m);
  return m;
}

export const BRIDGE_W = 2.6;
const ARCH_H = 0.14;
export const bridgeArch = (x, L) => ARCH_H * Math.sin(Math.PI * Math.min(1, Math.max(0, (x + L * 0.5) / L)));

/** Cầu gỗ chi tiết: ván riêng từng tấm, dầm khúc gỗ tròn, cột quấn thừng, tay vịn hai tầng, giàn chéo xuống nước. */
function buildBridge(group, sprites, br) {
  bridgeMats();
  const L = br.len, W = BRIDGE_W;
  const root = new THREE.Group();
  root.position.set(br.pos.x, 0, br.pos.y);
  root.rotation.y = Math.atan2(-br.dir.y, br.dir.x);
  group.add(root);
  const r = rng(Math.floor(Math.abs(br.pos.x * 131 + br.pos.y * 17)));
  const arch = (x) => bridgeArch(x, L);
  const pw = 0.28, pt = 0.08, pitch = pw + 0.055;
  const n = Math.floor(L / pitch);
  for (let i = 0; i < n; i++) {
    const x = -L * 0.5 + pitch * 0.5 + i * pitch;
    const m = new THREE.Mesh(new THREE.BoxGeometry(pw, pt, W - r.range(0, 0.18)), plankMats[r.int(0, 3)]);
    m.position.set(x, 0.03 + arch(x) + r.range(-0.012, 0.012), r.range(-0.05, 0.05));
    m.rotation.set(r.range(-0.015, 0.015), r.range(-0.03, 0.03), 0);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const sz of [-W * 0.5 + 0.22, W * 0.5 - 0.22]) {
    for (let k = 0; k < 6; k++) {
      const xa = -L * 0.5 + (L * k) / 6, xb = -L * 0.5 + (L * (k + 1)) / 6;
      logMesh(root, V(xa - 0.04, arch(xa) - 0.1, sz), V(xb + 0.04, arch(xb) - 0.1, sz), 0.11);
    }
  }
  const np = Math.max(3, Math.round(L / 1.7));
  const xs = [];
  for (let b = 0; b <= np; b++) xs.push(-L * 0.5 + 0.25 + ((L - 0.5) * b) / np);
  for (const sz of [-W * 0.5 + 0.06, W * 0.5 - 0.06]) {
    const tops = [];
    xs.forEach((x, bi) => {
      const yb = arch(x);
      const endPost = bi === 0 || bi === xs.length - 1;
      const topY = yb + (endPost ? 0.74 : 0.64);
      logMesh(root, V(x, WATER_Y - 0.3, sz), V(x, topY, sz), endPost ? 0.1 : 0.08);
      const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, endPost ? 0.11 : 0.09, 0.07, 7), barkMat);
      capM.position.set(x, topY + 0.03, sz);
      root.add(capM);
      for (const [yy, rr, hh] of [[0.56, 0.1, 0.09], [0.3, 0.095, 0.06]]) {
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, hh, 8), ropeMat);
        rp.position.set(x, yb + yy, sz);
        root.add(rp);
      }
      tops.push(V(x, yb + 0.56, sz));
    });
    for (let k = 0; k < tops.length - 1; k++) {
      logMesh(root, tops[k], tops[k + 1], 0.05);
      logMesh(root, tops[k].clone().setY(tops[k].y - 0.26), tops[k + 1].clone().setY(tops[k + 1].y - 0.26), 0.035);
    }
    for (let k = 0; k < xs.length - 1; k++) {
      const xa = xs[k], xb = xs[k + 1];
      logMesh(root, V(xa, arch(xa) - 0.25, sz), V(xb, WATER_Y + 0.3, sz), 0.045);
      logMesh(root, V(xa, WATER_Y + 0.3, sz), V(xb, arch(xb) - 0.25, sz), 0.045);
    }
  }
  for (const x of xs) logMesh(root, V(x, arch(x) - 0.14, -W * 0.5), V(x, arch(x) - 0.14, W * 0.5), 0.07);
  // đá kê hai đầu cầu
  const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
  for (const ex of [-L * 0.5 - 0.3, L * 0.5 + 0.3]) for (const ez of [-W * 0.5 - 0.2, W * 0.5 + 0.2]) {
    sprites.add('env/rock2.png', br.pos.x + ex * c + ez * s, 0, br.pos.y - ex * s + ez * c, 0.03);
  }
}

// ------------------------------------------------------------------ thác nước
function buildWaterfall(group, sprites) {
  const feet = terrace(group, sprites, 15, 0, -43, 16, 9, 6.2, 4411, 3, true, -40);
  const wm = waterMat({ speed: 3.2, edgeFoam: 0.7, alphaMid: 0.82, shallow: [0.70, 0.88, 0.90] });
  const top = 6.4, zt = -37.8, zb = -36.9, w = 2.4, segs = 8;
  const pos = [], uv = [];
  for (let s = 0; s < segs; s++) {
    const ya = top - ((top - WATER_Y - 0.6) * s) / segs, yb = top - ((top - WATER_Y - 0.6) * (s + 1)) / segs;
    const za = zt + (zb - zt) * Math.pow(s / segs, 2), zb2 = zt + (zb - zt) * Math.pow((s + 1) / segs, 2);
    const va = (s / segs) * top, vb = ((s + 1) / segs) * top;
    const q = [[15 - w / 2, ya, za, 0, va], [15 + w / 2, ya, za, 1, va], [15 + w / 2, yb - 0.6, zb2, 1, vb],
      [15 - w / 2, ya, za, 0, va], [15 + w / 2, yb - 0.6, zb2, 1, vb], [15 - w / 2, yb - 0.6, zb2, 0, vb]];
    for (const v of q) { pos.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const fall = new THREE.Mesh(g, wm);
  fall.renderOrder = 2;
  group.add(fall);
  const back = new THREE.Mesh(new THREE.BoxGeometry(13, 4.4, 0.8), wallMaterial());
  back.position.set(15, -1.6, -38.9);
  group.add(back);
  const crest = new THREE.Mesh(ribbonGeometry([v2(15, -44), v2(15, zt)], w, top + 0.03), wm);
  group.add(crest);
  const mm = new THREE.MeshBasicMaterial({ color: srgb(0.95, 0.98, 1.0), transparent: true, opacity: 0.45, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const rr = 0.55 + 0.12 * i;
    const s = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 5), mm);
    s.scale.y = 0.6;
    s.position.set(15 + (i - 2) * 0.55, WATER_Y + 0.15, -37.2 + 0.25 * (i % 2));
    group.add(s);
  }
  return feet;
}

// ------------------------------------------------------------------ khung núi đồi quanh bản đồ (không để lộ khoảng trống)
function buildFrame(group, sprites, feet) {
  const R = rng(8108);
  const exits = EXITS.map((k) => ANCHORS[k]);
  const nearExit = (x, z, r) => exits.some((e) => Math.hypot(e.x - x, e.y - z) < r);
  // bờ Bắc: dãy đồi cao nhiều tầng; bờ Đông/Tây: đồi thấp hơn; bờ Nam để trống cho camera
  for (let x = RECT.x0 - 6; x <= RECT.x1 + 6; x += 9) {
    const z = RECT.z0 - 4.5 + R.range(-0.8, 0.8);
    if (nearExit(x, RECT.z0, 7) || Math.abs(x - 15) < 10) continue;
    terrace(group, sprites, x + R.range(-1, 1), 0, z, 10.5, 7.5, R.range(1.8, 2.8), R.int(1, 1e6), 2, true, 99, feet);
    terrace(group, sprites, x + R.range(-2, 2), 0, z - 8, 12, 8, R.range(3.2, 4.5), R.int(1, 1e6), 2, true, 99, feet);
  }
  for (const sx of [-1, 1]) {
    for (let z = RECT.z0 + 2; z <= RECT.z1 - 8; z += 8) {
      const x = sx > 0 ? RECT.x1 + 4.5 : RECT.x0 - 4.5;
      if (nearExit(sx > 0 ? RECT.x1 : RECT.x0, z, 7.5)) continue;
      if (sx < 0 && z > 18) continue; // cửa suối chảy ra mép Tây
      terrace(group, sprites, x, 0, z + R.range(-1, 1), 7.5, 8.5, R.range(1.4, 2.4), R.int(1, 1e6), 2, true, 99, feet);
    }
  }
  // rừng thông nền phía sau khung
  for (let x = RECT.x0 - 30; x <= RECT.x1 + 30; x += 2.6) {
    for (let z = RECT.z0 - 30; z <= RECT.z1 + 4; z += 2.6) {
      const p = v2(x + R.range(-0.9, 0.9), z + R.range(-0.9, 0.9));
      const inside = p.x > RECT.x0 - 2 && p.x < RECT.x1 + 2 && p.y > RECT.z0 - 2;
      if (inside) continue;
      if (p.y > RECT.z1 - 6 && Math.abs(p.x) < RECT.x1 + 8) continue;
      if (Math.hypot(p.x - 15, p.y + 43) < 9) continue;
      if (R.f() < 0.72) sprites.add(`hd2d/octo/pine_${R.int(0, 3)}.png`, p.x, 0, p.y, R.range(0.022, 0.03), { foot: 2 });
    }
  }
}

// ------------------------------------------------------------------ tia nắng
function sunShaft(group, [x, y, z], w, h, alpha) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: shared.uTime, alpha: { value: alpha }, strength: { value: 1 }, phase: { value: x * 1.72 + z } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: /* glsl */`
      uniform float uTime, alpha, strength, phase; varying vec2 vUv;
      void main(){
        float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float fall = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
        float flick = 0.82 + 0.18 * sin(uTime * 0.6 + phase + vUv.x * 5.0);
        gl_FragColor = vec4(vec3(1.0, 0.94, 0.78) * alpha * strength * edge * fall * flick, 1.0);
      }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  q.position.set(x, y, z);
  q.rotation.z = -0.42;
  group.add(q);
  return m;
}

// ------------------------------------------------------------------ va chạm
function makeWorld(stream, sIdx, bridges, feet) {
  const solid = feet.filter((f) => f.top > 0.3);
  /** Kael đứng trên cầu nào (toạ độ dọc/ngang cầu), hoặc null. */
  const onBridge = (p) => {
    for (const br of bridges) {
      const rel = sub(p, br.pos);
      const along = dot(rel, br.dir), perp = cross(rel, br.dir);
      if (Math.abs(along) < br.len * 0.5 + 0.6 && Math.abs(perp) < BRIDGE_W * 0.5 - 0.05) return { br, along, perp };
    }
    return null;
  };
  return {
    blocked(p) {
      if (!inRect(p, 0.5)) return true;
      if (sIdx.dist(p, 6) < LIP && !onBridge(p)) return true;
      for (const f of solid) {
        const dx = (p.x - f.cx) / f.rx, dz = (p.y - f.cz) / f.rz;
        if (dx * dx + dz * dz < 1.3 && pointInPolygon(p, f.pts)) return true;
      }
      // chân tháp canh đổ nát
      const r = ANCHORS.ruin;
      if (Math.abs(p.x - (r.x - 0.9)) < 0.7 && Math.abs(p.y - (r.y + 0.1)) < 0.7) return true;
      if (Math.abs(p.x - (r.x + 1.3)) < 0.55 && Math.abs(p.y - (r.y - 0.3)) < 0.55) return true;
      return false;
    },
    height(p) {
      const b = onBridge(p);
      if (!b) return 0;
      const L = b.br.len, pt = 0.08;
      const x = b.along;
      if (Math.abs(x) <= L * 0.5) return 0.03 + pt * 0.5 + bridgeArch(x, L);
      return (0.03 + pt * 0.5) * Math.max(0, Math.min(1, 1 - (Math.abs(x) - L * 0.5) / 0.6));
    },
  };
}
