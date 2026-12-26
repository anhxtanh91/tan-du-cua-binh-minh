// Sprite3D kiểu Godot: mặt phẳng đứng quay về camera, texture sheet (hframes x vframes), lật ngang,
// modulate (màu nhân, >1 thì sáng hơn), pixel_size và offset tính bằng điểm ảnh như bản Godot.
import * as THREE from 'three';
import { tex, crispSprite } from '../materials.js';

const DEPTH = new WeakMap(); // texture -> vật liệu bóng đổ (không để trong userData vì clone() chép userData bằng JSON)

export class SheetSprite {
  /**
   * @param path ảnh sheet; hf/vf số cột/hàng; px = pixel_size; offsetY = offset.y của Sprite3D (pixel, tâm ở trên gốc)
   */
  constructor(path, { hf = 1, vf = 1, px = 0.03, offsetY = null, shaded = true, shadow = true, billboard = false, additive = false } = {}) {
    this.root = new THREE.Group();
    this.px = px;
    this.billboard = billboard;
    this.flip = false;
    this.modulate = new THREE.Color(1, 1, 1);
    this.alpha = 1;
    const MatC = shaded ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
    this.mat = new MatC({
      alphaTest: additive ? 0 : 0.5, side: THREE.DoubleSide, transparent: additive,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive,
    });
    if (shaded) this.mat.onBeforeCompile = (s) => { s.fragmentShader = crispSprite(s.fragmentShader); };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.castShadow = shadow;
    this.root.add(this.mesh);
    this.offsetY = offsetY;
    this.setSheet(path, hf, vf);
  }

  setSheet(path, hf = 1, vf = 1) {
    if (this.path === path && this.hf === hf && this.vf === vf) return;
    this.path = path; this.hf = hf; this.vf = vf;
    const base = path.isTexture ? path : tex(path);
    if (!this.texCache) this.texCache = new Map();
    let t = this.texCache.get(path);
    if (!t) {
      t = base.clone();
      t.needsUpdate = true;
      this.texCache.set(path, t);
    }
    t.repeat.set(1 / hf, 1 / vf);
    this.tex = t;
    this.mat.map = t;
    this.mat.needsUpdate = true;
    if (this.mesh.castShadow) {
      let dm = DEPTH.get(t);
      if (!dm) { dm = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); DEPTH.set(t, dm); }
      this.mesh.customDepthMaterial = dm;
    }
    const w = base.image.width / hf, h = base.image.height / vf;
    this.cw = w; this.ch = h;
    const oy = this.offsetY ?? h * 0.46;
    this.mesh.scale.set(w * this.px, h * this.px, 1);
    this.mesh.position.y = oy * this.px;
    this.frame(this.col || 0, this.row || 0);
  }

  frame(col, row) {
    this.col = col; this.row = row;
    const t = this.tex;
    const fx = this.flip ? -1 : 1;
    t.repeat.x = fx / this.hf;
    t.offset.set((this.flip ? col + 1 : col) / this.hf, 1 - (row + 1) / this.vf);
  }
  setFlip(f) { if (f !== this.flip) { this.flip = f; this.frame(this.col, this.row); } }
  setFrameIndex(i) { this.frame(i % this.hf, Math.floor(i / this.hf)); }

  tint(r, g, b, a = 1) {
    this.mat.color.setRGB(r, g, b);
    if (a < 1 || this.mat.transparent) { this.mat.transparent = true; this.mat.opacity = a; this.mat.depthWrite = a > 0.98; }
    else this.mat.opacity = 1;
  }

  update(camera) {
    if (this.billboard) this.mesh.quaternion.copy(camera.quaternion);
  }
}

/** Sprite một ảnh đơn (không sheet), có thể đổi ảnh theo khung hình (danh sách ảnh). */
export class FrameSprite extends SheetSprite {
  constructor(paths, opts) {
    super(paths[0], opts);
    this.paths = paths;
  }
  show(i) { this.setSheet(this.paths[((i % this.paths.length) + this.paths.length) % this.paths.length]); }
}
