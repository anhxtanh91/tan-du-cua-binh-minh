// Nhãn chữ nổi trong cảnh của chế độ xây dựng: tên quái, tên người, tên vùng. Luôn nằm trên mọi vật.
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';

/** Một dòng chữ cao k mét (size đổi cỡ sau này). */
export function label(txt, color) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const font = '600 26px Segoe UI, sans-serif'; x.font = font;
  const w = cv.width = Math.ceil(x.measureText(txt).width) + 12; cv.height = 40; x.font = font;
  x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#1a0806'; x.fillStyle = color;
  x.strokeText(txt, w / 2, 29); x.fillText(txt, w / 2, 29);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = mirror.k;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, fog: false }));
  s.size = (k) => s.scale.set((k * w) / 40, k, 1);
  s.size(0.62); s.renderOrder = 1000;
  return s;
}
