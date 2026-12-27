// Phần nhìn thấy được của các nút kiểu Godot: ảnh, sprite, lưới, vật liệu, đèn, chữ 3D.
// Logic chỉ đổi thuộc tính (texture, frame, modulate...); syncTree() mỗi khung hình chép sang three.js.
import { mirror } from '../engine/mirror.js';
import * as THREE from 'three';
import { relief } from '../map/relief.js';
import { shared, tex, srgb, crispSprite } from '../materials.js';
import { Vector2, Vector3, Color, Rect2i } from './math.js';
import { GdObject, GdNode, Node3D, Signal, viewport } from './nodes.js';

const SP = THREE.SRGBColorSpace;
/** Nén phần sáng vượt uLitCap trên nhân vật, giữ nguyên sắc độ màu gốc và màu đèn. */
const softLit = (m, crisp) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uLitCap = shared.uLitCap;
    s.fragmentShader = (crisp ? crispSprite(s.fragmentShader) : s.fragmentShader).replace('#include <common>', '#include <common>\nuniform float uLitCap;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 litSum = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
      float litK = max(litSum.r, max(litSum.g, litSum.b)) / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.001);
      if (litK > uLitCap) { float k = uLitCap * (1.0 + 0.25 * log(litK / uLitCap)) / litK; reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }`);
  };
  m.customProgramCacheKey = () => `softLit${!!crisp}`;
  return m;
};
/** Kéo sprite nhân vật về phía camera một chút để ván cầu / mép cỏ trước chân không che mất. */
const DEPTH_PULL = 0.45;

// ------------------------------------------------------------ ảnh
export class Image extends GdObject {
  static FORMAT_RGBA8 = 5;
  constructor(w, h) { super(); this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.cx = this.cv.getContext('2d', { willReadFrequently: true }); }
  static create(w, h) { return new Image(w, h); }
  is_compressed() { return false; }
  convert() {}
  decompress() {}
  fill_rect(r, c) { const p = r.position, s = r.size; this.cx.clearRect(p.x, p.y, s.x, s.y); if (c.a > 0) { this.cx.fillStyle = c.css(); this.cx.fillRect(p.x, p.y, s.x, s.y); } }
  set_pixel(x, y, c) { this.fill_rect(new Rect2i(x, y, 1, 1), c); }
  blit_rect(src, r, at) { const p = r.position, s = r.size; this.cx.clearRect(at.x, at.y, s.x, s.y); this.cx.drawImage(src.cv, p.x, p.y, s.x, s.y, at.x, at.y, s.x, s.y); }
  get_region(r) { const i = new Image(r.size.x, r.size.y); i.blit_rect(this, r, new Vector2()); return i; }
  duplicate() { return this.get_region(new Rect2i(0, 0, this.w, this.h)); }
  flip_x() { const d = this.duplicate(); this.cx.clearRect(0, 0, this.w, this.h); this.cx.save(); this.cx.translate(this.w, 0); this.cx.scale(-1, 1); this.cx.drawImage(d.cv, 0, 0); this.cx.restore(); }
}
export class Texture2D extends GdObject {
  constructor(three, path = '') { super(); this.t = three; this.resource_path = path; }
  get_width() { return this.t.image?.width || 0; }
  get_height() { return this.t.image?.height || 0; }
  get_image() { const i = new Image(this.get_width(), this.get_height()); i.cx.drawImage(this.t.image, 0, 0); return i; }
}
export class ImageTexture extends Texture2D {
  static from_canvas(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = SP; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return new ImageTexture(t); }
  static create_from_image(img) { return ImageTexture.from_canvas(img.cv); }
}
const texCache = new Map();
/** load('res://assets/...png') -> Texture2D dùng chung. */
export function load(path) {
  let p = path.replace('res://assets/', '');
  if (p.startsWith('gen/')) p = '../bake/' + p;
  if (!texCache.has(p)) texCache.set(p, new Texture2D(tex(p), 'res://assets/' + p));
  return texCache.get(p);
}
/** Danh sách ảnh có thật (scene nạp từ assets/manifest.json) để ResourceLoader.exists trả lời đúng. */
export const manifest = new Set();
export const ResourceLoader = { exists: (p) => manifest.has(p.replace('res://assets/', '')) };

// ------------------------------------------------------------ hằng số
export const BaseMaterial3D = { SHADING_MODE_UNSHADED: 0, TRANSPARENCY_ALPHA: 1, CULL_DISABLED: 2, BLEND_MODE_ADD: 1, BILLBOARD_ENABLED: 1, TEXTURE_FILTER_NEAREST: 0, TEXTURE_FILTER_LINEAR: 1 };
export const SpriteBase3D = { ALPHA_CUT_DISABLED: 0, ALPHA_CUT_DISCARD: 1 };
export const GeometryInstance3D = { SHADOW_CASTING_SETTING_OFF: 0, SHADOW_CASTING_SETTING_ON: 1 };
export const Mesh = { PRIMITIVE_TRIANGLES: 3 };
const setCol = (c, g, k = 1) => c.setRGB(g.r * k, g.g * k, g.b * k, SP);

// ------------------------------------------------------------ vật liệu
export class StandardMaterial3D extends GdObject {
  albedo_color = new Color(1, 1, 1); albedo_texture = null; emission_enabled = false; emission = new Color(); emission_energy_multiplier = 1;
  shading_mode = 1; transparency = 0; blend_mode = 0; cull_mode = 0; billboard_mode = 0; billboard_keep_scale = false; render_priority = 0; roughness = 1; texture_filter = 3; no_depth_test = false;
  _three = null; _k = '';
  /** Vật liệu có sẵn trong dữ liệu nướng: chỉ theo dõi màu/phát sáng để logic đổi được. */
  static baked(three, d) {
    const m = new StandardMaterial3D();
    m._three = three; m._baked = true;
    if (d.color) m.albedo_color = new Color(...d.color);
    if (d.emission) { m.emission_enabled = true; m.emission = new Color(...d.emission); m.emission_energy_multiplier = d.emission_energy ?? 1; }
    m.shading_mode = d.unshaded ? 0 : 1; m.transparency = d.transparency || 0; m.billboard_mode = d.billboard || 0;
    m._sync();
    return m;
  }
  _sync() {
    const c = this.albedo_color, e = this.emission;
    if (!this._three) {
      const o = { side: this.cull_mode === 2 ? THREE.DoubleSide : THREE.FrontSide };
      if (this.albedo_texture) o.map = this.albedo_texture.t;
      if (this.transparency === 1) { o.transparent = true; o.depthWrite = false; }
      if (this.blend_mode === 1) { o.blending = THREE.AdditiveBlending; o.transparent = true; o.depthWrite = false; o.fog = false; }
      if (this.no_depth_test) o.depthTest = false;
      this._three = this.shading_mode === 0 ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: this.roughness });
    }
    const k = `${c.r},${c.g},${c.b},${c.a},${e.r},${e.g},${e.b},${this.emission_energy_multiplier}`;
    if (k === this._k) return this._three;
    const first = !this._k; this._k = k;
    if (first && this._baked) return this._three;
    const t = this._three;
    if (t.color) { setCol(t.color, c); t.opacity = c.a * (this.shading_mode === 0 && this.transparency === 1 && !this.albedo_texture && this.blend_mode === 0 ? 0.45 : 1); /* trộn màu tuyến tính + phơi sáng cao: lớp phủ mờ của Godot phải loãng hơn */ if (this.emission_enabled) { if (t.emissive) { setCol(t.emissive, e); t.emissiveIntensity = this.emission_energy_multiplier; } else { const q = new THREE.Color(); setCol(q, e, 1); t.color.add(q.multiplyScalar(this.emission_energy_multiplier * 0.5)); } } }
    return t;
  }
}

// ------------------------------------------------------------ lưới
class PrimitiveMesh extends GdObject {
  material = null;
  _geo() { const k = this._key(); if (k !== this._gk) { this._gk = k; this._g = this._make(); } return this._g; }
}
export class BoxMesh extends PrimitiveMesh { size = new Vector3(1, 1, 1); _key() { return `${this.size}`; } _make() { return new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z); } }
export class QuadMesh extends PrimitiveMesh { size = new Vector2(1, 1); _key() { return `${this.size}`; } _make() { return new THREE.PlaneGeometry(this.size.x, this.size.y); } }
export class SphereMesh extends PrimitiveMesh { radius = 0.5; height = 1; radial_segments = 16; rings = 8; _key() { return `${this.radius},${this.height}`; } _make() { return new THREE.SphereGeometry(this.radius, this.radial_segments, this.rings).scale(1, this.height / (2 * this.radius), 1); } }
export class CylinderMesh extends PrimitiveMesh { top_radius = 0.5; bottom_radius = 0.5; height = 2; radial_segments = 24; _key() { return `${this.top_radius},${this.bottom_radius},${this.height}`; } _make() { return new THREE.CylinderGeometry(this.top_radius, this.bottom_radius, this.height, this.radial_segments); } }
export class TorusMesh extends PrimitiveMesh { inner_radius = 0.5; outer_radius = 1; rings = 32; ring_segments = 8; _key() { return `${this.inner_radius},${this.outer_radius}`; } _make() { const r = (this.outer_radius - this.inner_radius) / 2; return new THREE.TorusGeometry(this.inner_radius + r, r, this.ring_segments, this.rings).rotateX(Math.PI / 2); } }
export class SurfaceTool {
  v = [];
  begin() {} set_smooth_group() {} generate_normals() {}
  add_vertex(p) { this.v.push(p.x, p.y, p.z); }
  commit() {
    const a = new Float32Array(this.v);
    for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } // Godot xếp đỉnh thuận chiều kim đồng hồ
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals();
    return { _geo: () => g, material: null };
  }
}
/** Lưới lấy từ world.bin. build(node) dựng object three theo đúng vật liệu nướng. */
export class BakedMesh { constructor(world, n) { this.world = world; this.n = n; } }

export class MeshInstance3D extends Node3D {
  mesh = null; material_override = null; cast_shadow = 1; _cur = null; _m0 = undefined;
  _sync() {
    const m = this.mesh, mo = this.material_override;
    const mat = mo?._sync ? mo._sync() : m?.material?._sync ? m.material._sync() : null;
    const geo = m?._geo ? m._geo() : m;
    if (geo !== this._g || mat !== this._mat) {
      this._g = geo; this._mat = mat;
      if (this._cur) this._o3.remove(this._cur);
      this._cur = null;
      if (m instanceof BakedMesh) {
        this._cur = m.world.buildMesh(m.n);
        if (this._m0 === undefined) this._m0 = mat; // vật liệu gốc đã có sẵn trong lưới nướng
        else if (this._cur && mat && this._m0 !== mat) this._cur.traverse((o) => { if (o.isMesh) o.material = mat; });
      } else if (geo && mat) { this._cur = new THREE.Mesh(geo, mat); this._cur.castShadow = !!this.cast_shadow && !mat.transparent; this._cur.receiveShadow = mo?.shading_mode !== 0; }
      if (this._cur) {
        this._cur.renderOrder = mo?.render_priority || 0;
        // vòm kết giới trùm cả làng: vẽ trước mặt nước, kẻo nước mới đào bị bạc màu
        const g = this._cur.geometry;
        if (mat?.transparent && g) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * Math.max(this.scale.x, this.scale.y, this.scale.z) > 20) this._cur.renderOrder = -2; }
        this._o3.add(this._cur); }
    }
    if (this._cur && mo?.billboard_mode) faceCam(this._cur, this);
  }
}

// ------------------------------------------------------------ sprite
let camQ = new THREE.Quaternion(), camPos = new THREE.Vector3();
const pq = new THREE.Quaternion();
function faceCam(o, node) { // quay mặt về camera, trừ góc quay của các nút cha
  pq.identity();
  for (let n = node; n instanceof Node3D; n = n._up) if (n._r.x || n._r.y || n._r.z) pq.premultiply(n._o3.quaternion);
  o.quaternion.copy(pq.invert()).multiply(camQ);
}
const BLOB = new THREE.PlaneGeometry(0.85, 0.5).rotateX(-Math.PI / 2);
let blobTex = null;
function blobMat() {
  if (!blobTex) {
    const W = 24, H = 14, d = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[(y * W + x) * 4 + 3] = 255 * THREE.MathUtils.smoothstep(1 - Math.hypot((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1), 0, 0.6);
    blobTex = new THREE.DataTexture(d, W, H);
    blobTex.needsUpdate = true;
  }
  return new THREE.MeshBasicMaterial({ map: blobTex, color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
export class Sprite3D extends Node3D {
  texture = null; hframes = 1; vframes = 1; frame = 0; pixel_size = 0.01; offset = new Vector2(); flip_h = false; centered = true;
  billboard = 0; shaded = false; alpha_cut = 0; transparent = true; no_depth_test = false; render_priority = 0; cast_shadow = 1; texture_filter = 3; double_sided = true;
  region = null; material_override = null;
  actor = false;                   // nhân vật vẽ bằng khung riêng: vẫn kéo về phía camera và có bóng tiếp đất
  _md = new Color(1, 1, 1); _msh = null; _gk = ''; _mk = '';
  get modulate() { return this._md; } set modulate(c) { this._md.set(c); }
  get frame_coords() { return new Vector2(this.frame % this.hframes, Math.floor(this.frame / this.hframes)); }
  set frame_coords(v) { this.frame = v.y * this.hframes + v.x; }
  _sync() {
    const t = this.texture?.t, img = t?.image;
    if (!img?.width) { if (this._msh) this._msh.visible = false; return; }
    if (this._special) { // cỏ cây lay gió, ngọn lửa: dựng một lần từ dữ liệu nướng
      if (!this._msh) { this._msh = this._special(); if (this._msh) this._o3.add(this._msh); this._special = null; }
      return;
    }
    if (this._isSpecial) return;
    const a = this._md.a, crisp = this.vframes === 24, mk = `${crisp}${this.shaded}${this.alpha_cut}${this.no_depth_test}${a < 0.999}`;
    if (!this._msh || mk !== this._mk) {
      this._mk = mk;
      const o = { side: this.double_sided ? THREE.DoubleSide : THREE.FrontSide, alphaTest: this.alpha_cut ? Math.min(0.5, a * 0.5) : 0.01, transparent: !this.alpha_cut || a < 0.999 };
      if (!this.alpha_cut) o.depthWrite = false;
      if (this.no_depth_test) o.depthTest = false;
      const m = this.shaded ? softLit(new THREE.MeshLambertMaterial(o), crisp) : new THREE.MeshBasicMaterial(o);
      m.defines = { ...m.defines, BEND_RIGID: 1 };
      if (!this._msh) { this._msh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
        // pháp tuyến chếch lên: nhân vật ăn sáng cả từ nắng trên cao lẫn đèn sau lưng, không thành bóng đen
        for (let i = 0; i < 4; i++) this._msh.geometry.attributes.normal.setXYZ(i, 0, 0.8, 0.6);
        this._o3.add(this._msh);
      } else { this._msh.material.dispose(); this._msh.material = m; }
      this._msh.castShadow = !!this.cast_shadow && this.shaded; this._msh.receiveShadow = this.shaded;
      this._msh.renderOrder = this.render_priority;
      this._tx = null;
    }
    const msh = this._msh, m = msh.material;
    msh.visible = true;
    if (this._tx !== t) {
      const had = !!m.map; m.map = t; if (!had) m.needsUpdate = true; this._tx = t;
      if (msh.castShadow) {
        // hình được kéo về phía camera (DEPTH_PULL) nhưng bóng phải đổ từ đúng chỗ chân đứng, không thì trông như bay
        const d = msh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
        d.defines = { ...d.defines, BEND_RIGID: 1 };
        d.onBeforeCompile = (s) => {
          s.uniforms.uPull = { value: msh.position };
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uPull;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= uPull;');
        };
      }
    }
    setCol(m.color, this._md); m.opacity = a;
    if (a < 0.999 && this.alpha_cut) m.alphaTest = Math.max(0.01, a * 0.5);
    const gk = `${img.width},${img.height},${this.hframes},${this.vframes},${this.frame},${this.pixel_size},${this.offset.x},${this.offset.y},${this.flip_h}`;
    if (gk !== this._gk) {
      this._gk = gk;
      const W = img.width, H = img.height, px = this.pixel_size;
      const [rx, ry, rw, rh] = this.region || [(this.frame % this.hframes) * (W / this.hframes), Math.floor(this.frame / this.hframes) * (H / this.vframes), W / this.hframes, H / this.vframes];
      const w = rw * px, h = rh * px, x0 = this.offset.x * px - (this.centered ? w / 2 : 0), y0 = this.offset.y * px - (this.centered ? h / 2 : 0);
      msh.geometry.attributes.position.array.set([x0, y0 + h, 0, x0 + w, y0 + h, 0, x0, y0, 0, x0 + w, y0, 0]);
      let u0 = rx / W, u1 = (rx + rw) / W; if (this.flip_h) [u0, u1] = [u1, u0];
      const v0 = 1 - (ry + rh) / H, v1 = 1 - ry / H;
      msh.geometry.attributes.uv.array.set([u0, v1, u1, v1, u0, v0, u1, v0]);
      msh.geometry.attributes.position.needsUpdate = msh.geometry.attributes.uv.needsUpdate = true;
      msh.geometry.computeBoundingSphere();
    }
    if (this.billboard) faceCam(msh, this);
    else if (this.actor || this.vframes >= 3) { // nhân vật
      const g = this.global_position;
      msh.position.set(camPos.x - g.x, camPos.y - g.y, camPos.z - g.z).normalize().multiplyScalar(DEPTH_PULL);
      msh.position.y /= this._sc.y || 1;
      if (this.shaded) this._contact(msh, a);
    }
  }
  /** Bóng tiếp đất: vệt tối nhỏ ngay dưới chân để nhân vật đứng hẳn xuống mặt đất. */
  _contact(msh, a) {
    const b = this._blob ??= new THREE.Mesh(BLOB, blobMat());
    if (b.parent !== this._o3) this._o3.add(b);
    b.visible = a > 0.05 && this.get_parent()?._floor !== false;
    b.material.opacity = 0.7 * a;
    b.position.set(0, 0.035 - this.position.y, 0.06);
    b.renderOrder = msh.renderOrder - 0.5;
  }
  _freed() { this._msh?.geometry.dispose(); this._blob?.material.dispose(); }
}

// ------------------------------------------------------------ chữ 3D
export class Label3D extends Node3D {
  text = ''; pixel_size = 0.005; font_size = 32; outline_size = 12; billboard = 0; no_depth_test = false; render_priority = 0; width = 500; autowrap_mode = 0;
  _md = new Color(1, 1, 1); outline_modulate = new Color(0, 0, 0);
  get modulate() { return this._md; } set modulate(c) { this._md.set(c); }
  _sync() {
    const k = `${this.text}|${this._md.css()}|${this.pixel_size}|${this.font_size}`;
    if (k !== this._k) {
      this._k = k;
      if (this._msh) { this._o3.remove(this._msh); this._msh.material.map?.dispose(); this._msh.geometry.dispose(); this._msh = null; }
      if (this.text) {
        const S = 2, cv = document.createElement('canvas'), cx = cv.getContext('2d'), font = `600 ${this.font_size * S}px 'Segoe UI', 'Noto Sans', sans-serif`;
        cx.font = font;
        const lines = [];
        for (const para of this.text.split('\n')) { let cur = ''; for (const w of para.split(' ')) { const n = cur ? cur + ' ' + w : w; if (this.autowrap_mode && cx.measureText(n).width > this.width * S) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur); }
        const pad = this.outline_size * S, lh = this.font_size * S * 1.25;
        cv.width = Math.ceil(Math.max(...lines.map((l) => cx.measureText(l).width)) + pad * 2); cv.height = Math.ceil(lines.length * lh + pad * 2);
        cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = this.outline_size * S * 0.9;
        lines.forEach((l, i) => { const y = pad + lh * (i + 0.5); cx.strokeStyle = this.outline_modulate.css(); cx.strokeText(l, cv.width / 2, y); cx.fillStyle = this._md.css(); cx.fillText(l, cv.width / 2, y); });
        const t = new THREE.CanvasTexture(cv); t.colorSpace = SP;
        const px = this.pixel_size / S;
        this._msh = new THREE.Mesh(new THREE.PlaneGeometry(cv.width * px, cv.height * px), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: !this.no_depth_test, side: THREE.DoubleSide, fog: false }));
        this._msh.renderOrder = 10 + this.render_priority;
        this._msh.scale.x = mirror.k;
        this._o3.add(this._msh);
      }
    }
    if (this._msh && this.billboard) faceCam(this._msh, this);
  }
}

// ------------------------------------------------------------ đèn, camera
export class OmniLight3D extends Node3D {
  light_energy = 1; omni_range = 5; omni_attenuation = 1; shadow_enabled = false; light_specular = 0.5; _lc = new Color(1, 1, 1);
  get light_color() { return this._lc; } set light_color(c) { this._lc.set(c); }
  _sync(ctx) { if (this.light_energy > 0.01) ctx.lights.push(this); }
}
export class Camera3D extends Node3D {
  constructor(three) { super(); this.three = three; }
  _apply() { this._local(); this.three.position.set(this._p.x, this._p.y, this._p.z); this.three.rotation.order = 'YXZ'; this.three.rotation.set(this._r.x, this._r.y, this._r.z); this.three.updateMatrixWorld(); }
  is_position_behind(p) { return new THREE.Vector3(p.x, p.y + relief.lift(p.x, p.z), p.z).applyMatrix4(this.three.matrixWorldInverse).z > 0; }
  /** Điểm trên khung giao diện 480 x 270 (có viền đen hai bên khi cửa sổ khác tỉ lệ 16:9). */
  unproject_position(p) {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(this.three), W = innerWidth, H = innerHeight, k = Math.min(W / 480, H / 270);
    return new Vector2(((v.x * mirror.k * 0.5 + 0.5) * W - (W - 480 * k) / 2) / k, ((0.5 - v.y * 0.5) * H - (H - 270 * k) / 2) / k);
  }
}

/** Nhân vật đi trên lưới va chạm (physics.js): trượt theo vách, bám dốc/bậc thang, rơi tự do khi hụt chân. */
export class CharacterBody3D extends Node3D {
  velocity = new Vector3(); physics = null; _floor = true;
  is_on_floor() { return this._floor; }
  /** Kael: hàm (x, z) trả về true nếu bước tới đó là sang vùng còn khoá (map/gates.js). */
  border = null;
  _free(x, z) {
    const w = this.physics;
    if (this.border?.(x, z)) return false;
    if (w.blocked({ x, y: z })) return false;
    for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2; if (w.blocked({ x: x + Math.cos(t) * 0.24, y: z + Math.sin(t) * 0.24 })) return false; }
    return true;
  }
  _blockScore(x, z) {
    const w = this.physics;
    let s = this.border?.(x, z) ? 10 : 0;
    if (w.blocked({ x, y: z })) s += 4;
    for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2; if (w.blocked({ x: x + Math.cos(t) * 0.24, y: z + Math.sin(t) * 0.24 })) s += 1; }
    return s;
  }
  _unstuck() {
    const p = this._p, w = this.physics;
    w.curY = p.y;
    if (this._free(p.x, p.z)) return;
    for (let r = 0.08; r <= 2.2; r += (r < 0.92 ? 0.08 : 0.16)) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const nx = p.x + Math.cos(a) * r, nz = p.z + Math.sin(a) * r;
        if (this._free(nx, nz)) { p.x = nx; p.z = nz; return; }
      }
    }
  }
  move(dx, dz) {
    const p = this._p, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.16)), w = this.physics;
    dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      w.curY = p.y;
      if (this._free(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; }
      else if (dx && this._free(p.x + dx, p.z)) p.x += dx;
      else if (dz && this._free(p.x, p.z + dz)) p.z += dz;
      else {
        const cur = this._blockScore(p.x, p.z);
        if (cur > 0 && this._blockScore(p.x + dx, p.z + dz) < cur) { p.x += dx; p.z += dz; }
        else if (cur > 0 && dx && this._blockScore(p.x + dx, p.z) < cur) p.x += dx;
        else if (cur > 0 && dz && this._blockScore(p.x, p.z + dz) < cur) p.z += dz;
        else break;
      }
    }
  }
  move_and_collide(v) { this.move(v.x, v.z); }
  move_and_slide() {
    const dt = this.dt, v = this.velocity, p = this._p;
    this._unstuck();
    if (v.x || v.z) this.move(v.x * dt, v.z * dt);
    this.physics.curY = p.y;
    const g = this.physics.groundAt(p.x, p.z, p.y);
    if (g === null) { p.y += v.y * dt; this._floor = false; return; }
    if (p.y - g > 0.4) { p.y = Math.max(g, p.y + Math.min(v.y, -2) * dt); this._floor = p.y <= g; } else { p.y += (g - p.y) * Math.min(1, dt * 18); this._floor = true; }
  }
}

// ------------------------------------------------------------ lớp phủ 2D (trò câu cá vẽ trực tiếp lên canvas)
export class CanvasLayer extends GdNode {
  layer = 1; _on = true; _el = null;
  get visible() { return this._on; } set visible(v) { this._on = v; if (this._el) this._el.style.display = v ? 'block' : 'none'; }
  show() { this.visible = true; } hide() { this.visible = false; }
}
export class Control extends GdNode {
  draw = new Signal(); mouse_filter = 0;
  _cx = null;
  attach(root) { const c = document.createElement('canvas'); c.width = 480 * 3; c.height = 270 * 3; c.style.cssText = 'position:absolute;left:0;top:0;width:480px;height:270px;display:none'; root.appendChild(c); this._cx = c.getContext('2d'); return c; }
  queue_redraw() { const c = this._cx; if (!c) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1440, 810); c.scale(3, 3); this.draw.emit(); }
  draw_rect(r, col) { this._cx.fillStyle = col.css(); this._cx.fillRect(r.position.x, r.position.y, r.size.x, r.size.y); }
  draw_string(font, at, txt, align, w, size, col) { const c = this._cx; c.font = `600 ${size}px 'Segoe UI','Noto Sans',sans-serif`; c.textAlign = 'center'; c.fillStyle = col.css(); c.fillText(txt, at.x + w / 2, at.y); }
  draw_line(a, b, col, w) { const c = this._cx; c.strokeStyle = col.css(); c.lineWidth = w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  draw_arc(p, r, a, b, n, col) { const c = this._cx; c.strokeStyle = col.css(); c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, r, a, b); c.stroke(); }
}
export const ThemeDB = { fallback_font: null };
export const HORIZONTAL_ALIGNMENT_CENTER = 1;

/** Chép vị trí/hiển thị của mọi nút đang hiện sang three; trả về danh sách đèn đang sáng. */
export function syncTree(root, camera) {
  camera.getWorldQuaternion(camQ); camPos.copy(camera.position);
  const ctx = { lights: [] };
  const walk = (n) => {
    if (n instanceof Node3D) {
      const o = n._o3;
      o.visible = n.visible;
      if (!n.visible) return;
      const p = n._p, r = n._r, s = n._sc;
      if (o.position.x !== p.x || o.position.y !== p.y || o.position.z !== p.z) o.position.set(p.x, p.y, p.z);
      if (o.rotation.x !== r.x || o.rotation.y !== r.y || o.rotation.z !== r.z) o.rotation.set(r.x, r.y, r.z);
      if (o.scale.x !== s.x || o.scale.y !== s.y || o.scale.z !== s.z) o.scale.set(s.x || 1e-5, s.y || 1e-5, s.z || 1e-5);
      n._sync?.(ctx);
    }
    for (const k of n._kids) if (!n.$freed) walk(k);
  };
  walk(root);
  return ctx.lights;
}
export { srgb, viewport };
