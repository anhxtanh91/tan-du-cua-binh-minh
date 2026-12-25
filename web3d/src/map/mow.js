// Chém bụi, cỏ: cây biến mất, lá và cành văng ra rồi rơi xuống đất. Chỉ là chuyện lúc chơi: không ghi vào bản đồ hay bản lưu,
// vào chế độ xây dựng thì mọi bụi cỏ hiện lại.
import * as THREE from 'three';
import { CELL, KINDS, kindOf, leafAtlas } from './leafArt.js';
import { rustle } from '../engine/audio.js';

const MAX = 1000, PX = 0.017;            // số mảnh nhiều nhất cùng lúc, cỡ một điểm ảnh của lá (m), nhỏ hơn ảnh bụi để lá không to quá
const REGROW = 180, FAR = 25;           // mọc lại sau 3 phút, khi Kael đã đi xa
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const HEAVY = new Set(['canh', 'gai', 'nhanh', 'hoa']);
const rand = (a, b) => a + Math.random() * (b - a);

export class Mow {
  constructor(map) {
    this.map = map;
    this.cells = null;
    this.gone = new Set();
    this.queue = [];
    this.bits = [];
    this.next = 0;
  }

  // ------------------------------------------------------------ cây nào chém được
  add(p, kind, mat, at) {
    const k = `${Math.floor(p.x / 2)},${Math.floor(p.z / 2)}`;
    if (!this.cells.has(k)) this.cells.set(k, []);
    this.cells.get(k).push({ ...at, p, kind, mat });
  }
  /** Các cây vẽ gộp trong im. */
  take(im) {
    const tex = im.userData.node?.tex, kind = typeof tex === 'string' && kindOf(tex), M = new THREE.Matrix4();
    const many = im.userData.cut;                              // lớp hoa cỏ nhỏ (flora.js): mỗi cây một loại, null là chém không đứt
    if (!kind && !many?.length) return;
    for (let i = 0; i < im.count; i++) {
      if (many && !many[i]) continue;
      im.getMatrixAt(i, M);
      if (Math.abs(M.elements[5]) < 1e-3) continue;             // đã xoá trong bản đồ, hoặc nằm giữa lòng sông
      M.premultiply(im.matrixWorld);
      this.add(new THREE.Vector3().setFromMatrixPosition(M), many?.[i] ?? kind, im.material, { im, i });
    }
  }
  /** Một ô cây hoang (wild.js) mọc thêm, hoặc dọn đi (ims: Set). */
  plant(ims) { if (this.cells) for (const im of ims) this.take(im); }
  uproot(ims) {
    if (!this.cells) return;
    for (const [k, l] of this.cells) if (l.some((e) => ims.has(e.im))) { const left = l.filter((e) => !ims.has(e.im)); if (left.length) this.cells.set(k, left); else this.cells.delete(k); }
    for (const e of this.gone) if (ims.has(e.im)) this.gone.delete(e);
    this.queue = this.queue.filter((q) => !ims.has(q.e.im));
  }
  /** Lưới 2 m chứa mọi bụi cỏ đang hiện: cây có sẵn {im, i} và cây đặt thêm {o}. */
  index() {
    const { world, objects } = this.map;
    this.cells = new Map();
    const host = this.map.host;
    for (const [z, group] of Object.entries(world.zones)) {
      if (z !== '' && !host.OUTDOOR_ZONES.includes(z)) continue;
      group.updateMatrixWorld(true);
      group.traverse((im) => {
        if (im.isInstancedMesh && im.parent !== this.map.group) this.take(im);
      });
    }
    for (const o of objects) {
      const kind = o.pre.inst && kindOf(o.p);
      if (kind) this.add(new THREE.Vector3(o.x, o.y, o.z), kind, o.pre.inst[0].src.material, { o });
    }
  }

  /**
   * Chém quanh (x, y, z) trong bán kính r. dir {x, y}: hướng chém, chỉ cắt phía trước mặt nếu front.
   * Trả về số cây bị cắt.
   */
  cut(x, y, z, r, dir, front = false) {
    if (!this.cells) this.index();
    let n = 0;
    for (let cz = Math.floor((z - r) / 2); cz <= Math.floor((z + r) / 2); cz++) for (let cx = Math.floor((x - r) / 2); cx <= Math.floor((x + r) / 2); cx++) {
      for (const e of this.cells.get(`${cx},${cz}`) ?? []) {
        const dx = e.p.x - x, dz = e.p.z - z, d = Math.hypot(dx, dz);
        if (this.gone.has(e) || e.im?.visible === false || d > r || Math.abs(e.p.y - y) > 1.5) continue;
        if (front && d > 0.7 && dx * dir.x + dz * dir.y < d * 0.1) continue;
        this.gone.add(e);
        e.t = 0;
        // lưỡi kiếm quét ngang: cây ở xa và ở cuối đường quét bay sau một nhịp
        this.queue.push({ e, dir, wait: front ? 0.03 + d * 0.025 : 0 });
        n++;
      }
    }
    if (n) rustle(Math.min(1, 0.55 + n * 0.1));
    return n;
  }
  hide(e, off) {
    if (e.o) { this.map.grove.hide(e.o, off); return; }
    if (off) { e.im.getMatrixAt(e.i, e.M = new THREE.Matrix4()); e.im.setMatrixAt(e.i, ZERO); } else if (e.M) { e.im.setMatrixAt(e.i, e.M); e.M = null; }
    e.im.instanceMatrix.needsUpdate = true;
  }
  /** Trả mọi bụi cỏ về chỗ cũ (trước khi xây dựng, hoặc nạp bản đồ khác). */
  reset() {
    this.queue.length = 0;
    for (const e of this.gone) this.hide(e, false);
    this.gone.clear();
    this.cells = null;
    if (this.mesh) { this.bits.forEach((b) => { b.on = false; }); this.mesh.visible = false; }
  }

  // ------------------------------------------------------------ lá văng
  build() {
    const at = this.atlas = leafAtlas(), s = CELL * PX, geo = new THREE.PlaneGeometry(s, s);
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
    geo.setAttribute('cell', this.cell);
    const mat = new THREE.MeshLambertMaterial({ map: at.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vec2(cell.x, ${at.rows - 1}.0 - cell.y) + uv) / vec2(${at.cols}.0, ${at.rows}.0);`)
        // nhận sáng như ảnh bụi cỏ đứng (mặt quay về máy quay), để lá cùng tông với bụi và khỏi chớp đen khi lộn vòng
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 0.0, 1.0);')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 0.15, 1.0, 0.0)).xyz);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3);
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.name = 'la-vang';
    for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, ZERO); this.bits.push({ on: false }); }
    this.map.world.zoneGroup('').add(m);
    this.obj = new THREE.Object3D();
    this.flat = new THREE.Quaternion();
    this.eu = new THREE.Euler();
  }
  burst({ p, kind, mat }, dir) {
    if (!this.mesh) this.build();
    const K = KINDS[kind], tint = tintOf(mat), c = new THREE.Color();
    for (let k = 0; k < K.n; k++) {
      const i = this.next = (this.next + 1) % MAX, b = this.bits[i], [cx, cy, name] = this.atlas.pick(kind);
      const heavy = HEAVY.has(name), a = rand(0, Math.PI * 2), q = Math.sqrt(Math.random()) * K.r, h = rand(0.08, 1) * K.h, out = rand(0.6, 2.8), push = rand(0.4, 3.4);
      Object.assign(b, {
        on: true, t: 0, land: 0, heavy, x: p.x + Math.cos(a) * q, y: p.y + h, z: p.z + Math.sin(a) * q * 0.6 + 0.05,
        g: p.y + 0.02 + (i % 9) * 0.003,
        vx: Math.cos(a) * out + dir.x * push, vz: Math.sin(a) * out + dir.y * push, vy: rand(1.8, 5.4) * (heavy ? 0.85 : 1),
        rx: rand(0, 6.3), ry: rand(0, 6.3), rz: rand(0, 6.3), wx: rand(5, 11), wy: rand(4, 9), wz: rand(-9, 9),
        ph: rand(0, 6.3), sway: heavy ? 0.1 : rand(0.5, 1.2), rest: rand(1.6, 3.2), s: rand(0.75, 1.15),
      });
      this.cell.setXY(i, cx, cy);
      this.mesh.setColorAt(i, c.copy(tint).multiplyScalar(rand(0.85, 1.15)));
    }
    this.cell.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }

  update(dt) {
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      if ((q.wait -= dt) > 0) continue;
      this.queue.splice(i, 1);
      this.hide(q.e, true);
      this.burst(q.e, q.dir);
    }
    const me = this.map.host._player.position;
    for (const e of this.gone) {
      e.t += dt;
      if (e.t > REGROW && Math.hypot(e.p.x - me.x, e.p.z - me.z) > FAR) { this.hide(e, false); this.gone.delete(e); }
    }
    if (this.mesh?.visible) this.fly(dt);
  }
  fly(dt) {
    const { obj: o, flat, eu, mesh } = this;
    let live = 0;
    for (let i = 0; i < MAX; i++) {
      const b = this.bits[i];
      if (!b.on) continue;
      live++;
      b.t += dt;
      let k = b.s;
      if (!b.land) {
        // văng mạnh lúc đầu rồi lực cản hãm lại, lá nhẹ chao qua chao lại trong khi rơi
        const drag = Math.exp(-dt * (b.heavy ? 1.1 : 2.4)), top = b.heavy ? -6 : -1.5;
        b.vx *= drag; b.vz *= drag;
        b.vy = Math.max(top, b.vy - (b.heavy ? 11 : 8.5) * dt);
        const sway = Math.sin(b.t * 5 + b.ph) * b.sway * Math.min(1, b.t * 2);
        b.x += (b.vx + sway) * dt; b.z += (b.vz + sway * 0.3) * dt; b.y += b.vy * dt;
        const spin = b.vy < 0 && !b.heavy ? 0.55 : 1;
        b.rx += b.wx * dt * spin; b.ry += b.wy * dt * spin; b.rz += b.wz * dt * spin;
        if (b.y <= b.g) { b.y = b.g; b.land = b.t; }
      }
      // lật nghiêng qua lại nhưng luôn hé mặt về phía máy quay, để thấy rõ gân và viền lá
      o.quaternion.setFromEuler(eu.set(Math.sin(b.rx) * 0.95 - 0.4, Math.sin(b.ry) * 0.95, b.rz));
      if (b.land) {
        const q = b.t - b.land;
        o.quaternion.slerp(flat.setFromEuler(eu.set(-Math.PI / 2 + 0.25, 0, b.rz)), Math.min(1, q * 7));   // nằm ép xuống đất
        k *= 1 - THREE.MathUtils.smoothstep(q, b.rest, b.rest + 0.6);
        if (q > b.rest + 0.6) { b.on = false; k = 0; }
      }
      o.position.set(b.x, b.y + (b.land ? 0.05 : 0), b.z);
      o.scale.setScalar(k);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (!live) mesh.visible = false;
  }
}

/** Màu nhuộm của cây, để lá văng ra đúng tông với bụi. */
function tintOf(mat) {
  const m = mat.userData.mod?.value;
  return m ? new THREE.Color(m.x, m.y, m.z) : mat.color?.clone() ?? new THREE.Color(1, 1, 1);
}
