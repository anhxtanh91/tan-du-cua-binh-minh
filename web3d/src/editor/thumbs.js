// Ảnh nhỏ của vật trong danh mục: vẽ bằng một renderer riêng cỡ nhỏ, ánh sáng đơn giản.
import * as THREE from 'three';
import { level } from '../engine/bend.js';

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
/** Nền đảo tô màu bằng shader riêng: trong ảnh nhỏ thì tô theo độ cao và độ dốc cho giống, cát, đá, cỏ. */
function paint(m) {
  const { position: p, normal: n } = m.geometry.attributes, c = new Float32Array(p.count * 3), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) q.set(n.getY(i) < 0.75 ? 0x8d8578 : p.getY(i) < 1 ? 0xd9c28c : 0x6f9440).toArray(c, i * 3);
  m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
  m.material = new THREE.MeshLambertMaterial({ vertexColors: true });
}
export function thumb(pre) {
  if (!r) {
    r = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, antialias: true });
    r.setSize(SIZE, SIZE, false);
    scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.6);
    sun.position.set(-3, 6, 5);
    scene.add(sun, new THREE.AmbientLight(0xdfe8ff, 1.5));
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 900);
  }
  const o = pre.make(), box = pre.box, c = box.getCenter(new THREE.Vector3()), d = box.getSize(new THREE.Vector3()).length() / 2 || 1;
  o.traverse((m) => { if (m.isMesh) { if (m.material.isShaderMaterial) m.visible = false; else if (m.name === 'đất đảo') paint(m); else m.material = simple(m.material); } });
  scene.add(o);
  const dir = pre.sprite ? new THREE.Vector3(0, 0.05, 1) : new THREE.Vector3(0.45, 0.5, 1);
  cam.position.copy(c).addScaledVector(dir.normalize(), d / Math.sin(0.21) * (pre.sprite ? 0.86 : 0.92));
  cam.lookAt(c);
  level(() => r.render(scene, cam));
  scene.remove(o);
  return r.domElement.toDataURL();
}
export function dropThumbs() { r?.dispose(); r?.forceContextLoss(); r = null; mats.clear(); }
