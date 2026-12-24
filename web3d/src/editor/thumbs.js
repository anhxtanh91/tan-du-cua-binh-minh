// Ảnh nhỏ của vật trong danh mục: vẽ bằng một renderer riêng cỡ nhỏ, ánh sáng đơn giản.
import * as THREE from 'three';

const SIZE = 88;
let r = null, scene, cam;
const mats = new Map();
function simple(m) {
  if (mats.has(m)) return mats.get(m);
  const map = m.map ?? m.userData.map?.value ?? null;
  const s = new THREE.MeshLambertMaterial({ map, color: m.color ?? 0xffffff, vertexColors: !!m.vertexColors, alphaTest: m.alphaTest, side: THREE.DoubleSide, transparent: m.transparent, opacity: m.opacity });
  mats.set(m, s);
  return s;
}
export function thumb(pre) {
  if (!r) {
    r = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: true });
    r.setSize(SIZE, SIZE, false);
    scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.6);
    sun.position.set(-3, 6, 5);
    scene.add(sun, new THREE.AmbientLight(0xdfe8ff, 1.5));
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
  }
  const o = pre.make(), box = pre.box, c = box.getCenter(new THREE.Vector3()), d = box.getSize(new THREE.Vector3()).length() / 2 || 1;
  o.traverse((m) => { if (m.isMesh) { if (m.material.isShaderMaterial) m.visible = false; else m.material = simple(m.material); } });
  scene.add(o);
  const dir = pre.sprite ? new THREE.Vector3(0, 0.05, 1) : new THREE.Vector3(0.45, 0.5, 1);
  cam.position.copy(c).addScaledVector(dir.normalize(), d / Math.sin(0.21) * (pre.sprite ? 0.86 : 0.92));
  cam.lookAt(c);
  r.render(scene, cam);
  scene.remove(o);
  return r.domElement.toDataURL();
}
export function dropThumbs() { r?.dispose(); r?.forceContextLoss(); r = null; mats.clear(); }
