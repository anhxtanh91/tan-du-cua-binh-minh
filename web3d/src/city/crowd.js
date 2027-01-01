// Dân thành phố: ai cũng theo lịch (people.js), đi bằng đường tìm trên lưới, vẽ một lượt bằng instancing. Người ở xa Kael chỉ tính giờ tới nơi, không dò đường.
import * as THREE from 'three';
import { slimTex } from '../engine/quality.js';
import { BASE, shared } from '../materials.js';
import { height, site } from './site.js';
import { cargoArt } from './port.js';

const PX = 0.035, CELLP = 64, MAX = 560, NEAR = 58;
const ACT_ROWS = ['hammer', 'sweep', 'water', 'hoe', 'pray', 'sit', 'eat', 'read', 'talk', 'hawk', 'stretch', 'knit', 'play', 'draw_water', 'lamp', 'lift', 'doze', 'stir', 'chop', 'wave'];
const FPS = { hammer: 10, chop: 9, hoe: 8, sweep: 8, water: 7, pray: 4, sit: 4, eat: 6, read: 4, talk: 7, hawk: 8, stretch: 5, knit: 8, play: 12, draw_water: 7, lamp: 6, lift: 6, doze: 3, stir: 7, wave: 8 };
/** Bộ hình: neck là hàng điểm ảnh dưới cằm (dưới đó mới nhuộm áo), gain: áo gốc tối thì nhuộm sáng lên chừng ấy, acts là các động tác lấy từ ext/. */
const SHEETS = {
  farmer: { neck: 41, acts: ['hammer', 'hoe', 'lift', 'chop', 'talk', 'sit', 'eat', 'doze', 'sweep', 'hawk', 'stir', 'lamp', 'draw_water', 'wave', 'stretch', 'read'] },
  hanna: { neck: 41, acts: ['sweep', 'draw_water', 'talk', 'knit', 'sit', 'hawk', 'wave', 'eat', 'water', 'stir', 'pray', 'doze', 'stretch', 'lift', 'read', 'hoe'] },
  bram: { neck: 42, gain: 1.7, acts: ['hawk', 'talk', 'sit', 'eat', 'read', 'wave', 'lift', 'doze'] },
  garan: { neck: 42, gain: 1.2, acts: ['hammer', 'stir', 'talk', 'eat', 'chop', 'lift', 'stretch', 'sit'] },
  maren: { neck: 46, gain: 1.3, acts: ['sit', 'doze', 'read', 'talk', 'pray', 'sweep', 'eat', 'wave'] },
  elder_f: { neck: 42, acts: ['knit', 'sit', 'doze', 'sweep', 'hawk', 'talk', 'water', 'pray'] },
  girl: { neck: 46, acts: ['play', 'wave', 'sit', 'talk'] }, boy1: { neck: 46, acts: ['play', 'wave', 'sit', 'talk'] },
  guard: { neck: 43, acts: ['talk', 'lamp'] },
  lord: { neck: 41, gain: 2.4 }, mage: { neck: 42, gain: 2.2 }, ranger: { neck: 42, gain: 1.7 }, aldous: { neck: 46, gain: 1.3 },
  // người Elf: hình nền của dân thường, thêm tai nhọn và tóc dài khi nạp (elven)
  elf_m: { from: 'farmer', elf: 6, neck: 41, acts: ['hammer', 'hoe', 'lift', 'chop', 'talk', 'sit', 'eat', 'doze', 'sweep', 'hawk', 'stir', 'lamp', 'draw_water', 'wave', 'stretch', 'read'] }, elf_f: { from: 'hanna', elf: 3, neck: 41, acts: ['sweep', 'draw_water', 'talk', 'knit', 'sit', 'hawk', 'wave', 'eat', 'water', 'stir', 'pray', 'doze', 'stretch', 'lift', 'read', 'hoe'] },
  elf_girl: { from: 'girl', elf: 2, neck: 46, acts: ['play', 'wave', 'sit', 'talk'] }, elf_boy: { from: 'boy1', elf: 3, neck: 46, acts: ['play', 'wave', 'sit', 'talk'] },
  // dân làng chài Bến Thuyền Gió (nón lá, áo bà ba, đủ 8 hướng, giữ màu gốc k = 0)
  fisher_m: { neck: 0, acts: ['lift', 'stir', 'talk', 'sit', 'eat', 'doze', 'hammer', 'chop', 'lamp'] },
  fisher_f: { neck: 0, acts: ['lift', 'hawk', 'eat', 'doze', 'sweep', 'talk', 'stir', 'knit', 'water'] },
  fisher_vendor: { neck: 0, acts: ['lift', 'hawk', 'eat', 'doze', 'sweep', 'talk'] },
  boatwright: { neck: 0, acts: ['hammer', 'chop', 'stir', 'sit', 'doze', 'talk'] },
  fisher_elder_m: { neck: 0, acts: ['sit', 'doze', 'read', 'talk', 'stir'] },
  fisher_elder_f: { neck: 0, acts: ['talk', 'knit', 'sweep', 'water', 'stir', 'sit'] },
  fisher_boy: { neck: 0, acts: ['play', 'sit', 'doze', 'talk'] },
  fisher_girl: { neck: 0, acts: ['play', 'sit', 'talk'] },
  dog1: {}, cat: {}, gull1: {}, gull2: {}, chick_w: {}, chick_b: {},
};
const dir8 = (x, z) => [0, 7, 6, 5, 4, 3, 2, 1][((Math.round(Math.atan2(x, z) / (Math.PI / 4)) % 8) + 8) % 8];
const D4 = [0, 1, 1, 1, 2, 3, 3, 3];
const load = (p) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = BASE + p; });

/** Vẽ thêm tai nhọn và tóc dài cho một dải khung 64 x 64: rows[i] là hướng của hàng thứ i (0 nam, 2 tây, 4 bắc, 6 đông). long: tóc phủ thêm bao nhiêu điểm dưới tai. */
function elven(g, x0, y0, cols, rows, long) {
  const w = cols * CELLP, im = g.getImageData(x0, y0, w, rows.length * CELLP), D = im.data, at = (x, y) => (y * w + x) * 4, set = (k, c) => { D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255; };
  const isSkin = (k) => D[k + 3] > 128 && D[k] > 143 && D[k + 1] / D[k] < 0.84 && D[k + 1] / D[k] > 0.48 && D[k + 2] <= D[k + 1] + 5, isHair = (k) => D[k + 3] > 128 && D[k] > 40 && D[k] < 150 && D[k] > D[k + 2] * 1.15;
  const faces = [];
  rows.forEach((dir, j) => { for (let i = 0; i < cols; i++) { const X = i * CELLP, Y = j * CELLP; let top = -1; for (let y = 4; y < 60 && top < 0; y++) { let n = 0; for (let x = 8; x < 56; x++) n += D[at(X + x, Y + y) + 3] > 128; if (n > 3) top = y; } if (top < 0) continue; const n = [0, 0, 0]; for (let y = top; y < top + 19; y++) for (let x = 8; x < 56; x++) if (isSkin(at(X + x, Y + y))) { n[0]++; n[1] += y; n[2] += x; } faces.push({ dir, X, Y, top, off: n[0] > 12 ? n[1] / n[0] - top : 0 }); } });
  const L = faces.filter((f) => f.off && f.dir !== 4 && f.dir !== 3 && f.dir !== 5).map((f) => f.off).sort((a, b) => a - b), off = L[L.length >> 1] ?? 10;
  for (const f of faces) {
    const y = Math.round(f.top + off) + 1; let xl = 99, xr = -1, hair = [90, 60, 40], skin = [232, 176, 130];
    for (let q = 0; q < 2; q++) for (let x = 8; x < 56; x++) if (D[at(f.X + x, f.Y + y - q) + 3] > 128) { xl = Math.min(xl, x); xr = Math.max(xr, x); }
    if (xr < 0 || xr - xl > 24) { let c = 0, n = 0; for (let x = 8; x < 56; x++) if (D[at(f.X + x, f.Y + f.top + 2) + 3] > 128) { c += x; n++; } c = Math.round(c / Math.max(1, n)); xl = c - 7; xr = c + 7; }
    for (let v = 1; v < 7; v++) { const k = at(f.X + ((xl + xr) >> 1), f.Y + f.top + v); if (isHair(k)) hair = [D[k], D[k + 1], D[k + 2]]; }
    for (let v = 0; v < y - f.top + long; v++) for (let x = 8; x < 56; x++) { const k = at(f.X + x, f.Y + f.top + v); if (isHair(k) && !isSkin(k)) for (let c = 0; c < 3; c++) D[k + c] = Math.min(140, D[k + c] * 1.45 + 6); }
    hair = hair.map((v) => Math.min(140, v * 1.45 + 6));
    // tóc dài hai bên má và sau gáy
    const back = f.dir > 2 && f.dir < 6, side = f.dir === 2 ? 1 : f.dir === 6 ? -1 : 0, dark = hair.map((c) => c * 0.72);
    for (let v = 0; v < long + 3; v++) { const Y = f.Y + y + 1 + v, put = (x, c) => { const k = at(f.X + x, Y); if (D[k + 3] < 128 || !isSkin(k) || back) set(k, c); }; if (back) for (let x = xl + 1; x < xr; x++) put(x, (x + v) % 4 ? hair : dark); else if (side) { const b = side > 0 ? xr : xl; for (let q = 1; q < 5; q++) put(b - side * q, q % 2 ? hair : dark); } else { for (const [b, s] of [[xl, 1], [xr, -1]]) { put(b, hair); put(b + s, dark); } } }
    // tai nhọn chếch lên
    const ear = (x, s) => { for (const [a, b, c] of [[0, 0, skin], [0, -1, skin], [1, -1, skin], [2, -2, skin], [1, 0, skin.map((v) => v * 0.72)], [2, -1, skin.map((v) => v * 0.72)], [3, -3, skin], [3, -2, skin.map((v) => v * 0.6)]]) set(at(f.X + x + s * a, f.Y + y + b), c); };
    if (f.dir === 0 || f.dir === 4) { ear(xl, -1); ear(xr, 1); } else if (side) ear(Math.round((xl + xr) / 2) + side * 2, side); else { const s = f.dir === 1 || f.dir === 3 ? 1 : -1; ear(s > 0 ? xr - 1 : xl + 1, s); }
  }
  g.putImageData(im, x0, y0);
}
/** Tấm hình dân chung cho mọi thành phố trên bản đồ lớn (mỗi tấm hơn trăm MB, năm nơi năm tấm thì quá nặng máy); trang riêng của một nơi thì chỉ có người Elf khi nơi đó có rừng. */
let all = null;
const shared5 = (rest) => all ??= sheetArray(true, rest).catch((e) => { all = null; throw e; });
/** Gộp mọi bộ hình thành một mảng ảnh: mỗi lớp 12 x 16 ô; động tác lấy 6 trong 12 khung. */
async function sheetArray(elves, rest = async () => {}) {
  const S = {};
  const W = 768, H = 1024, layers = [], put = (draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(0, H); g.scale(1, -1); draw(g); layers.push(g.getImageData(0, 0, W, H).data); return layers.length - 1; };
  const imgs = await Promise.all(Object.entries(SHEETS).filter(([, s]) => !s.elf || elves).map(async ([id, s]) => [id, S[id] = { ...s }, await load(`anim8/${s.from ?? id}.png`), s.acts ? await load(`anim8/ext/${s.from ?? id}.png`) : null]));
  for (const q of imgs) if (q[1].elf) {
    await rest();      // vẽ tai và tóc Elf lên bản sao của hai tấm hình trước khi gộp
    const copy = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return [c, g]; }, [a, ga] = copy(q[2]), [b, gb] = copy(q[3]);
    for (const y of [0, 8]) elven(ga, 0, y * CELLP, 12, [0, 1, 2, 3, 4, 5, 6, 7], q[1].elf);
    for (const t of q[1].acts) elven(gb, 0, (8 + ACT_ROWS.indexOf(t) * 4) * CELLP, 12, [0, 2, 4, 6], q[1].elf);
    q[2] = a; q[3] = b;
  }
  for (const [, s, base, ext] of imgs) {
    s.layer = put((g) => g.drawImage(base, 0, 0)); await rest();
    s.at = {};
    for (let q = 0; q < (s.acts?.length ?? 0); q += 8) {
      const part = s.acts.slice(q, q + 8), layer = put((g) => part.forEach((a, i) => { const row = (8 + ACT_ROWS.indexOf(a) * 4) * CELLP; for (let f = 0; f < 6; f++) g.drawImage(ext, f * 2 * CELLP, row, CELLP, 4 * CELLP, ((i & 1) * 6 + f) * CELLP, (i >> 1) * 4 * CELLP, CELLP, 4 * CELLP); }));
      await rest();
      part.forEach((a, i) => { s.at[a] = [layer, (i & 1) * 6, (i >> 1) * 4]; });
    }
  }
  const data = new Uint8Array(W * H * 4 * layers.length);
  layers.forEach((d, i) => data.set(d, i * W * H * 4));
  const t = new THREE.DataArrayTexture(data, W, H, layers.length);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return [slimTex(t), S];
}

export class Crowd {
  /** rest: nơi này nằm trên bản đồ lớn, dùng tấm hình chung và nghỉ tay giữa chừng khi gộp ảnh. */
  async load(rest) { [this.tex, this.sheets] = await (rest ? shared5(rest) : sheetArray(site.forest)); return this; }
  build(scene, plan, world, doorOf) {
    this.world = world;
    this.people = site.makePeople(plan, world, doorOf);
    let seed = 5;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const p of this.people) {
      p.s = this.sheets[p.sheet]; p.c = new THREE.Color(p.tint).multiplyScalar((p.s.gain ?? 1) * (p.crown ? 1.5 : 1)); p.t = rnd() * 12; p.look = p.s.elf ? [2, 4, 2, 4, 3, 2, 5][Math.floor(rnd() * 7)] * 100 : ['farmer', 'hanna', 'girl', 'boy1', 'bram'].includes(p.sheet) ? (p.stripe && rnd() < 0.7 ? 6 + Math.floor(rnd() * 2) : Math.floor(rnd() * 6)) * 100 : 0; p.dir = 0; p.hidden = false; p.i = -1; p.wait = 0; p.leg = 0; p.big = p.beast ? 1 : (['girl', 'boy1', 'elf_girl', 'elf_boy', 'fisher_boy', 'fisher_girl'].includes(p.sheet) ? 1 : 0.97 + rnd() * 0.07);
      if (p.route) { p.x = p.route.pts[0].x; p.z = p.route.pts[0].z; p.y = p.route.pts[0].y; p.leg = 0; p.way = 1; p.hidden = true; }
      p.sched = p.sched.filter(([, act, at]) => act === 'nhà' || at);
      if (!p.route) { p.x = p.home?.x ?? 0; p.z = p.home?.z ?? 0; p.y = 0; }
    }
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(64, 64).translate(0, 27, 0).scale(PX, PX, PX);
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, pl.attributes[k]);
    g.setIndex(pl.index);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * 12), 12);
    [['iPos', 4, 0], ['iCell', 4, 4], ['iTint', 4, 8]].forEach(([n, c, o]) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, c, o)));
    const U = { tCrowd: { value: this.tex }, uPull: { value: new THREE.Vector3() }, uLitCap: shared.uLitCap }, vert = (pull) => (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iPos; attribute vec4 iCell; attribute vec4 iTint; uniform vec3 uPull; varying vec3 vCell; varying vec4 vTn; varying vec2 vC;')
        .replace('#include <begin_vertex>', `vec3 transformed = position * iPos.w + iPos.xyz ${pull ? '+ uPull' : ''}; vCell = vec3((iCell.y + uv.x) / 12.0, 1.0 - (iCell.z + 1.0 - uv.y) / 16.0, iCell.x); vTn = iTint; vC = vec2(iCell.w, (1.0 - uv.y) * 64.0);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tCrowd; varying vec3 vCell; varying vec4 vTn; varying vec2 vC;')
        .replace('#include <map_fragment>', `vec4 tx = texture(tCrowd, vec3(vCell.xy, floor(vCell.z + 0.5)));
          if (tx.a < 0.5) discard;
          vec3 sr = sqrt(tx.rgb); float gr = sr.g / max(sr.r, 0.01), l = dot(tx.rgb, vec3(0.3, 0.6, 0.1));
          float skin = step(0.56, sr.r) * step(gr, 0.84) * step(0.48, gr) * step(sr.b, sr.g + 0.02);
          float cell = floor(vC.x + 0.5), look = floor(cell / 100.0), neck = cell - look * 100.0;
          float sea = step(1.5, vTn.a), cloth = step(neck, floor(vC.y)) * step(1.0, neck) * (1.0 - skin) * (vTn.a - 2.0 * sea);
          // áo thuỷ thủ: thân kẻ ngang, quần sẫm
          float rowY = floor(vC.y) - neck;
          vec3 dye = mix(vTn.rgb, rowY > 10.0 ? vec3(0.05, 0.07, 0.13) : mod(rowY, 4.0) < 2.0 ? vec3(0.8, 0.77, 0.7) : vTn.rgb, sea);
          diffuseColor.rgb = mix(tx.rgb, dye * (l * 2.1 + 0.012), cloth);
          // màu tóc riêng từng người; 6, 7: khăn trùm đầu của dân biển
          float hair = step(0.5, look) * step(floor(vC.y), neck - 1.0) * (1.0 - skin) * step(sr.b * 1.06, sr.r);
          vec3 hue = look < 1.5 ? vec3(0.09, 0.075, 0.08) : look < 2.5 ? vec3(0.62, 0.4, 0.13) : look < 3.5 ? vec3(0.5, 0.17, 0.05) : look < 4.5 ? vec3(0.42, 0.4, 0.38) : look < 5.5 ? vec3(0.16, 0.08, 0.04) : rowY > -9.0 ? vec3(0.09, 0.06, 0.05) : look < 6.5 ? vec3(0.5, 0.05, 0.04) : vec3(0.06, 0.13, 0.3);
          diffuseColor.rgb = mix(diffuseColor.rgb, hue * (l * 4.0 + 0.02), hair);`);
    };
    // ảnh đã lật dọc sẵn khi gộp nên hàng 0 nằm trên cùng
    this.mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); this.mat.onBeforeCompile = vert(true); this.mat.customProgramCacheKey = () => 'dân';
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = vert(false); depth.customProgramCacheKey = () => 'dân bóng';
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.customDepthMaterial = depth; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.renderOrder = 3; this.U = U;
    // bóng tròn dưới chân
    const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32);
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 0.48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), MAX);
    this.blob.frustumCulled = false; this.m4 = new THREE.Matrix4();
    const art = cargoArt();
    this.packs = [0, 1, 2, 3, 4].map((i) => { const t = new THREE.CanvasTexture(art); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.2, 1); t.offset.set(i / 5, 0); const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.63), new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }), 60); m.frustumCulled = false; m.castShadow = true; m.renderOrder = 3; m.count = 0; return m; });
    scene.add(this.mesh, this.blob, ...this.packs);
    return this;
  }

  // ------------------------------------------------------------ lịch
  slot(p, min) { let i = 0; for (let k = 0; k < p.sched.length; k++) if (min >= p.sched[k][0]) i = k; return i; }
  /** Bắt đầu mục lịch thứ i. */
  begin(p, i) { p.i = i; p.leg = 0; const [, act, at] = p.sched[i]; p.act = act; p.loop = act.startsWith('vòng:') ? (Array.isArray(at) ? at : [at]) : null; p.doing = p.loop ? act.slice(5) : act; this.go(p, act === 'nhà' ? p.home : p.loop ? p.loop[0] : at); }
  go(p, goal) {
    p.goal = goal; p.path = null; p.ask && (p.ask.off = true); p.ask = null; p.done = 0;
    const d = Math.hypot(goal.x - p.x, goal.z - p.z);
    if (d < 0.5) { this.arrive(p); return; }
    p.hidden = false;
    p.trip = { x: p.x, z: p.z, len: d * 1.25 };
  }
  /** Đẩy điểm đứng ra vòng xoắn gần nhất chưa có người đứng để tránh nhiều NPC chồng khít tại 1 điểm. */
  freeSpot(p, x, z, minD = 0.78) {
    const busy = (u, v) => {
      for (const q of this.people) {
        if (q === p || q.hidden || q.beast || q.patrol || q.route || q.trip) continue;
        if (Math.hypot(q.x - u, q.z - v) < minD) return true;
      }
      return false;
    };
    if (!busy(x, z)) return [x, z];
    const ok = (u, v) => !this.world.solid(u, v, 0.2) && (!this.world.reach || this.world.reach[this.world.idx(u, v)] === 1);
    for (let ring = 1; ring <= 3; ring++) {
      const r = ring * 0.82;
      const n = 6 + ring * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.4;
        const u = x + Math.cos(a) * r, v = z + Math.sin(a) * r;
        if (ok(u, v) && !busy(u, v)) return [u, v];
      }
    }
    return [x, z];
  }
  arrive(p) {
    p.trip = p.path = null;
    const hide = p.act === 'nhà';
    if (!hide && !p.beast && !p.patrol && !p.route) {
      const [sx, sz] = this.freeSpot(p, p.goal.x, p.goal.z);
      p.x = sx; p.z = sz;
    } else {
      p.x = p.goal.x; p.z = p.goal.z;
    }
    p.dir = p.goal.dir ?? 0; p.moving = false; p.hidden = hide;
    p.wait = p.beast ? 1.5 + Math.random() * 6 : p.doing === 'play' ? 0.8 + Math.random() * 2.5 : p.doing === 'lamp' ? 1.6 : p.doing === 'lift' ? 1.8 + Math.random() : 5 + Math.random() * 9;
  }
  /** Đặt cả thành vào đúng chỗ của giờ này (lúc vào cảnh, lúc chỉnh giờ). */
  settle(min) {
    // Ẩn hết trước để freeSpot chỉ tính những người đã đặt xong, tránh xê dịch dây chuyền.
    for (const p of this.people) p.hidden = true;
    for (const p of this.people) {
      if (p.patrol) { p.on = this.duty(p, min); p.hidden = !p.on; this.beat(p, Math.random() * 40); continue; }
      if (p.route) { p.hidden = !this.duty(p, min); const L = p.route.pts, k = Math.floor(Math.random() * L.length), q = L[k]; p.x = q.x; p.y = q.y; p.z = q.z; p.leg = k; p.way = k === L.length - 1 ? -1 : k ? (Math.random() < 0.5 ? 1 : -1) : 1; p.idle = Math.random() * 4; p.doing = q.act; p.moving = false; continue; }
      const i = this.slot(p, min); p.i = i; const [, act, at] = p.sched[i];
      p.act = act; p.loop = act.startsWith('vòng:') ? (Array.isArray(at) ? at : [at]) : null; p.doing = p.loop ? act.slice(5) : act;
      p.leg = p.loop ? Math.floor(Math.random() * p.loop.length) : 0;
      if (p.ask) p.ask.off = true;
      p.ask = null; p.goal = act === 'nhà' ? p.home : p.loop ? p.loop[p.leg] : at; this.arrive(p); p.wait *= Math.random(); p.y = height(p.x, p.z);
    }
  }
  duty(p, min) { const [a, b] = (p.patrol ?? p.route).hours, h = min / 60; return a < b ? h >= a && h < b : h >= a || h < b; }
  /** Lính tuần đi dọc lộ trình vẽ sẵn. */
  beat(p, dt) {
    const w = p.patrol, { L, len, loop } = w.route;
    if ((p.wait -= dt) > 0) { p.moving = false; return; }
    p.moving = true;
    w.s += dt * p.speed * w.dir;
    if (loop) w.s = ((w.s % len) + len) % len; else if (w.s > len) { w.s = len; w.dir = -1; p.wait = 3; } else if (w.s < 0) { w.s = 0; w.dir = 1; p.wait = 3; }
    let s = w.s - w.back * w.dir; if (loop) s = ((s % len) + len) % len; else s = Math.min(len, Math.max(0, s));
    let e = L[0]; for (const q of L) if (s >= q[2]) e = q;
    const [a, b, at, l] = e, t = (s - at) / l, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    // hai người sóng đôi; tới góc thì chụm vào giữa cho khỏi nhảy chỗ
    const side = w.side * Math.min(1, Math.min(s - at, at + l - s) / 1.5);
    p.x = a[0] + (b[0] - a[0]) * t - uz * side; p.z = a[1] + (b[1] - a[1]) * t + ux * side;
    p.dir = dir8(ux * w.dir, uz * w.dir);
  }

  /** Đi qua lại dọc đường gấp khúc có độ cao, dừng ở những điểm có việc. */
  haul(p, dt) {
    const L = p.route.pts;
    if (p.idle > 0) { p.idle -= dt; p.moving = false; if (p.idle > 0) return; p.idle = 0; }
    if (L.length < 2) { p.idle = 30; p.doing = L[0].act; return; }
    let d = dt * p.speed;
    p.moving = true;
    while (d > 0) {
      if (p.leg + p.way < 0 || p.leg + p.way >= L.length) p.way *= -1;
      const q = L[p.leg + p.way], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dx, dy, dz);
      if (Math.hypot(dx, dz) > 0.05) p.dir = dir8(dx, dz);
      if (l > d) { p.x += (dx / l) * d; p.y += (dy / l) * d; p.z += (dz / l) * d; return; }
      p.x = q.x; p.y = q.y; p.z = q.z; p.leg += p.way; d -= l;
      if (q.wait) { p.idle = q.wait * (0.7 + Math.random() * 0.6); p.doing = q.act; p.moving = false; if (p.leg === 0 || p.leg === L.length - 1) p.way = p.leg ? -1 : 1; if (L.length === 2) p.dir = [0, 1, 7, 6, 2][Math.floor(Math.random() * 5)]; return; }
    }
  }
  /** Kiện hàng trên đầu người p. */
  carry(kind, p) { const m = this.packs[kind]; if (m.count >= 60) return; const u = this.U.uPull.value; m.setMatrixAt(m.count++, this.m4.makeTranslation(p.x + u.x, p.y + 1.36 + u.y + (p.moving ? Math.abs(Math.sin(p.t * 1.1)) * 0.035 : 0), p.z + u.z + 0.05)); m.instanceMatrix.needsUpdate = true; }

  update(dt, min, view, camera, kael) {
    this.world.step(3000);
    const A = this.buf.array;
    this.U.uPull.value.subVectors(camera.position, view).normalize().multiplyScalar(0.45);
    const nearList = [];
    let n = 0;
    for (const m of this.packs) m.count = 0;
    for (const p of this.people) {
      const dv = Math.hypot(p.x - view.x, p.z - view.z), close = dv < NEAR;
      if (p.patrol) {
        const on = this.duty(p, min);
        if (p.on !== on && dv > 45) { p.on = on; p.hidden = !on; }
        if (p.hidden) { if (dt && !close) this.beat(p, dt); continue; }
        if (p !== this.talking) this.beat(p, dt);
        p.y = p.patrol.y ?? height(p.x, p.z);
      } else if (p.route) {
        const on = this.duty(p, min);
        if (on !== !p.hidden && (dv > 45 || !close || (p.idle && !p.leg))) p.hidden = !on;
        if (p.hidden) continue;
        if (p !== this.talking) this.haul(p, dt);
      } else if (p !== this.talking) this.live(p, dt, min, view, close);
      if (p.hidden || !close || n >= MAX) continue;
      if (p.patrol?.y != null && this.sunk?.(p.x, p.z)) continue;      // đoạn tường đang hạ xuống thì lính trên đó cũng ẩn
      if (p.patrol?.y == null && !p.route) { const y = height(p.x, p.z); p.y += (y - p.y) * Math.min(1, dt * 14 + (Math.abs(y - p.y) > 1.5 ? 1 : 0)); }
      if (!p.beast && !p.patrol && !p.route) nearList.push(p);
      p.t += dt * (p.moving ? 7.2 * Math.max(1, p.speed * 0.55) : 6);
      const act = !p.moving && p.s.at?.[p.doing], s = p.s;
      let layer = s.layer, col = Math.floor(p.t) % 12, row = p.moving ? p.dir + 8 : p.dir;
      if (act && p !== this.talking) { layer = act[0]; col = act[1] + (Math.floor((p.t / 6) * (FPS[p.doing] ?? 6) * 0.5) % 6); row = act[2] + D4[p.dir]; }
      const o = n * 12;
      A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.big; A[o + 4] = layer; A[o + 5] = col; A[o + 6] = row; A[o + 7] = (s.neck ?? 0) + p.look; A[o + 8] = p.c.r; A[o + 9] = p.c.g; A[o + 10] = p.c.b; A[o + 11] = p.k * (p.guard ? 0.45 : 0.86) + (p.stripe ? 2 : 0);
      // hàng đang vác
      if (p.load !== undefined && p.moving && p.leg !== p.from) this.carry(p.load, p); else if (p.route?.load !== undefined && p.way === p.route.way && !p.idle) this.carry(p.route.load, p);
      this.blob.setMatrixAt(n, this.m4.makeTranslation(p.x, p.y + 0.03, p.z + 0.04));
      n++;
    }
    // Tách nhẹ các NPC đứng quá sát nhau trong tầm nhìn để không bao giờ bị trùng hình tại 1 điểm
    if (dt > 0 && nearList.length > 1) {
      const minD = 0.72;
      for (let i = 0; i < nearList.length; i++) {
        const a = nearList[i];
        if (a === this.talking || a.moving) continue;
        for (let j = i + 1; j < nearList.length; j++) {
          const b = nearList[j];
          if (b === this.talking || Math.abs(a.y - b.y) > 0.8) continue;
          let dx = a.x - b.x, dz = a.z - b.z;
          let d = Math.hypot(dx, dz);
          if (d >= minD) continue;
          if (d < 1e-3) { dx = Math.cos(i * 2.1 + j); dz = Math.sin(i * 2.1 + j); d = 1; }
          const push = Math.min(0.08, (minD - d) * 0.35);
          const ux = dx / d, uz = dz / d;
          const ax = a.x + ux * push, az = a.z + uz * push;
          if (!this.world.solid(ax, az, 0.2)) { a.x = ax; a.z = az; }
          if (!b.moving) {
            const bx = b.x - ux * push, bz = b.z - uz * push;
            if (!this.world.solid(bx, bz, 0.2)) { b.x = bx; b.z = bz; }
          }
        }
      }
    }
    this.count = n;
    this.mesh.geometry.instanceCount = n; this.buf.needsUpdate = true; this.blob.count = n; this.blob.instanceMatrix.needsUpdate = true;
    this.mesh.visible = this.blob.visible = n > 0;
  }
  live(p, dt, min, view, close) {
    const i = this.slot(p, min);
    if (i !== p.i) this.begin(p, i);
    if (!p.trip) { if (p.loop && p.loop.length > 1 && (p.wait -= dt) <= 0) { p.leg = (p.leg + 1) % p.loop.length; this.go(p, p.loop[p.leg]); } return; }
    if (p.path) { this.walk(p, dt * p.speed); return; }
    const t = p.trip, g = p.goal;
    if (p.ask) { p.moving = false; return; }
    if (close || Math.hypot(g.x - view.x, g.z - view.z) < 24) {
      // sắp lọt vào mắt Kael: xin đường thật, đứng đúng quãng đã đi
      const f = p.done / t.len;
      p.ask = this.world.ask(t.x, t.z, g.x, g.z, (pts) => {
        p.ask = null;
        if (!pts) { this.arrive(p); return; }
        p.path = pts; p.seg = 0; p.x = pts[0][0]; p.z = pts[0][1];
        if (f > 0) { let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); this.walk(p, len * f); }
      });
      return;
    }
    p.done += dt * p.speed * 4;
    if (p.done >= t.len) { this.arrive(p); return; }
    const f = p.done / t.len; p.x = t.x + (g.x - t.x) * f; p.z = t.z + (g.z - t.z) * f;
  }
  walk(p, d) {
    p.moving = true;
    while (d > 0) {
      const q = p.path[p.seg + 1];
      if (!q) { this.arrive(p); return; }
      const dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz);
      if (l > 0.05) p.dir = dir8(dx, dz);
      if (l <= d) { p.x = q[0]; p.z = q[1]; p.seg++; d -= l; } else { p.x += (dx / l) * d; p.z += (dz / l) * d; d = 0; }
    }
  }
  /** Người gần nhất Kael bắt chuyện được. */
  nearest(x, z, y, r = 1.7) { let b = null, bd = r; for (const p of this.people) if (!p.hidden && p.talk && Math.abs(p.y - y) < 1.2) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; }
  dispose() { this.tex.dispose(); if (!this.tex.image.data) all = null; }      // bản di động đã bỏ ảnh gốc (slimTex): lần sau phải gộp lại
}
export { dir8 };
