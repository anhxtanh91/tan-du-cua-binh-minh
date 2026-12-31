// Đạo cụ của các cảnh phim Chương 3 (film.js): đuốc lửa bập bùng, đèn dầu sống, cuộn sách, tù và, giày trẻ con, hòn đá ném, tên gãy, hào quang ký ức, sa bàn rễ bạc…
import * as THREE from 'three';
import { model } from '../ch2/rooms.js';
import { tex } from '../materials.js';

const { sin, cos } = Math;
const light = (col, r, op = 1) => new THREE.Mesh(
  new THREE.SphereGeometry(r, 10, 8),
  new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, toneMapped: false, fog: op >= 1, depthWrite: op >= 1 }),
);
const haloTexCache = {};
function radialTex(col, k = 1) {
  const key = `${col}:${k}`;
  if (haloTexCache[key]) return haloTexCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'), g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${col},${k})`);
  g.addColorStop(0.32, `rgba(${col},${k * 0.46})`);
  g.addColorStop(0.7, `rgba(${col},${k * 0.12})`);
  g.addColorStop(1, `rgba(${col},0)`);
  cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (haloTexCache[key] = t);
}
const addPlane = (w, h, texMap, col = '#ffffff', op = 0.85) => new THREE.Mesh(
  new THREE.PlaneGeometry(w, h),
  new THREE.MeshBasicMaterial({ map: texMap, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
);

const MAP = model((k) => {      // mặt sa bàn: rừng rêu, dãy núi phía bắc có cổng bỏ trống, khe vực, cầu rễ, Đại Thụ Mẹ
  k.box('soil', 0, 0, 0, 5.2, 0.12, 3.8, { t: [0.38, 0.52, 0.4] });
  k.box('#3e3124', 0, -0.08, 0, 5.4, 0.1, 4, { t: 0.78 });
  for (let i = 0; i < 42; i++) k.lump(['#2c4228', '#33502e', '#273c2a'][i % 3], sin(i * 2.4) * 2.3 * ((i % 7) / 7 + 0.15), 0.08, cos(i * 1.7) * 1.45, 0.24, 0.07, 0.2, { rough: 0.3, seed: i });
  for (let i = 0; i < 13; i++) { const x = -2.4 + i * 0.4; if (Math.abs(x) < 0.3) continue; k.lump('rock', x, 0.1, -1.52 - (i % 2) * 0.12, 0.32, 0.45 + (i % 3) * 0.14, 0.25, { rough: 0.5, seed: i, t: 0.75 }); }
  for (const e of [-1, 1]) k.box('castle', e * 0.2, 0.1, -1.42, 0.12, 0.44, 0.16, { t: 0.7 });
  k.box('castle', 0, 0.5, -1.42, 0.54, 0.1, 0.18, { t: 0.7 });
  k.box('#050506', 0, 0.1, -1.5, 0.3, 0.4, 0.06);
  k.box('#070b10', 0, 0.095, 0.62, 5.1, 0.03, 0.44);
  for (const x of [-0.055, 0.055]) k.bar('#d4e4e2', [x, 0.13, 0.35], [x * 2, 0.15, 0.92], 0.048);
  k.bar('#d4e4e2', [0.08, 0.12, 0.9], [1, 0.12, 1.3], 0.032);
  k.lathe('#b9c9c9', 1.05, 0.1, 1.35, [[0.14, 0], [0.06, 0.14], [0.05, 0.42], [0, 0.46]], { n: 10 });
  for (let i = 0; i < 9; i++) k.lump(['#e5f5f2', '#b7d2cf'][i % 2], 1.05 + cos(i * 2.2) * 0.17, 0.54 + (i % 3) * 0.07, 1.35 + sin(i * 2.2) * 0.14, 0.09, 0.07, 0.09, { seed: i });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.bar('#b9c9c9', [1.05, 0.12, 1.32], [1.05 + cos(a) * 0.62, 0.1, 1.32 + sin(a) * 0.32], 0.02); }
});

/** Sa bàn sống: dòng đuốc đỏ đổ từ cổng núi, men theo ba ngọn đèn sáng, tới cầu + rào cọc thả xuống được. */
function warMap() {
  const g = new THREE.Group(); g.add(MAP());
  const path = [[0, -1.4], [-0.7, -0.95], [0.55, -0.5], [-0.35, -0.05], [0, 0.34]].map(([x, z]) => new THREE.Vector3(x, 0.24, z));
  const way = new THREE.CatmullRomCurve3(path);
  // ánh hào quang mờ trên miệng cổng bỏ trống & cầu rễ bạc
  const gateGlow = addPlane(0.65, 0.45, radialTex('255,110,45', 0.8), '#ff7832', 0.45);
  gateGlow.rotation.x = -Math.PI / 2; gateGlow.position.set(0, 0.14, -1.35); g.add(gateGlow);
  const bridgeGlow = addPlane(0.95, 0.75, radialTex('170,255,235', 0.8), '#b8fff0', 0.32);
  bridgeGlow.rotation.x = -Math.PI / 2; bridgeGlow.position.set(0, 0.16, 0.62); g.add(bridgeGlow);
  g.lamps = path.slice(1, 4).map((p) => {
    const m = light('#d8fff0', 0.055); m.position.copy(p);
    const h = addPlane(0.32, 0.32, radialTex('185,255,230', 0.9), '#c8fff0', 0.42);
    h.rotation.x = -Math.PI / 2; h.position.set(0, -0.06, 0); m.add(h); g.add(m); return m;
  });
  const n = 165, red = g.red = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff7028', toneMapped: false }), n);
  const M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); red.frustumCulled = false; g.add(red);
  g.march = (u) => {
    for (let i = 0; i < n; i++) {
      const s = u * 1.25 - (i / n) * 0.9;
      if (s <= 0) { red.setMatrixAt(i, ZERO); continue; }
      const p = way.getPoint(Math.min(1, s) * (1 - ((i * 7) % 20) / 190));
      red.setMatrixAt(i, M.makeTranslation(p.x + sin(i * 12.9) * 0.11, p.y, p.z + cos(i * 7.3) * 0.075));
    }
    red.instanceMatrix.needsUpdate = true;
  };
  g.march(0);
  const dots = (k, col, f) => Array.from({ length: k }, (_, i) => {
    const m = light(col, 0.032); m.position.set(...f(i));
    const h = addPlane(0.14, 0.14, radialTex('190,235,255', 0.8), col, 0.45);
    h.rotation.x = -Math.PI / 2; m.add(h); g.add(m); return m;
  });
  g.bows = dots(14, '#bfe8ff', (i) => [-1.05 + i * 0.16, 0.2, 1 + (i % 2) * 0.08]);
  g.moss = dots(11, '#fff3c4', (i) => [-1.45 + sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.6, 0.17, -0.25 + cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.3]);
  for (const m of g.moss) m.visible = false;
  // thanh rào cọc thu nhỏ (ẩn cho tới khi Kael chọn Dựng rào)
  const stake = g.stake = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.2, 5), new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.9 }));
    b.position.set(-0.18 + i * 0.072, 0.09, 0); b.rotation.x = -0.35; stake.add(b);
  }
  stake.position.set(0, 0.12, 0.56); stake.visible = false; g.add(stake);
  g.userData.tick = (_dt, t) => {
    gateGlow.material.opacity = 0.36 + 0.16 * sin(t * 4.2);
    bridgeGlow.material.opacity = 0.26 + 0.08 * sin(t * 2.6);
    g.lamps.forEach((l, i) => { l.children[0].scale.setScalar(0.92 + 0.14 * sin(t * 5.2 + i * 1.7)); });
  };
  return g;
}

/** Ngọn lửa bập bùng cho đuốc / đèn dầu (dùng chung texture lửa trong game nếu có, kèm quầng sáng cộng). */
function makeFlame(w, h, col = '#ff9836', core = '#fff2a8', seed = 0) {
  const g = new THREE.Group();
  const outer = addPlane(w, h, radialTex('255,140,42', 1), col, 0.9);
  outer.position.y = h * 0.32;
  const inner = addPlane(w * 0.52, h * 0.65, radialTex('255,244,175', 1), core, 0.95);
  inner.position.set(0, h * 0.26, 0.01);
  const halo = addPlane(w * 2.8, w * 2.8, radialTex('255,130,36', 0.62), col, 0.42);
  halo.position.y = h * 0.24;
  // nếu có lửa vẽ tay torch_flame.png thì phủ thêm một lớp chéo cho rõ lưỡi lửa
  const tImg = tex('hd2d/torch_flame.png');
  const tongue = tImg ? addPlane(w * 0.92, h * 1.15, tImg, '#ffffff', 0.86) : null;
  if (tongue) { tongue.position.y = h * 0.34; tongue.material.blending = THREE.AdditiveBlending; g.add(tongue); }
  g.add(halo, outer, inner);
  g.userData.tick = (_dt, t) => {
    const f = 0.86 + 0.18 * sin(t * 11.3 + seed) + 0.1 * sin(t * 21.7 + seed * 1.9);
    const sx = 0.9 + 0.12 * sin(t * 9.7 + seed * 2.3);
    outer.scale.set(sx, f, 1); inner.scale.set(0.92 + 0.1 * sin(t * 15 + seed), 0.9 + 0.18 * sin(t * 19 + seed), 1);
    outer.rotation.z = sin(t * 7.2 + seed) * 0.12;
    if (tongue) { tongue.scale.set(sx, 0.88 + 0.2 * f, 1); tongue.rotation.z = sin(t * 8.4 + seed) * 0.1; }
    halo.material.opacity = 0.34 + 0.12 * f;
  };
  return g;
}

const PLAIN = {
  'tên giương': model((k) => {
    k.bar('#8c6b42', [0, 0, 0], [0, 0, 0.86], 0.016, { n: 6 });
    k.bar('#e6f4f2', [0, 0, 0.86], [0, 0, 1.03], 0.032, { n: 4, top: 0.002 });
    k.box('#9ad2be', -0.02, 0, 0.09, 0.012, 0.11, 0.18, { ry: 0.25 });
    k.box('#9ad2be', 0.02, 0, 0.09, 0.012, 0.11, 0.18, { ry: -0.25 });
    k.bar('#c9d8d8', [-0.02, -0.44, 0.42], [0, 0, 0.62], 0.015);
    k.bar('#c9d8d8', [0, 0, 0.62], [-0.02, 0.44, 0.42], 0.015);
  }),
  'tên gãy': model((k) => {
    k.bar('#8c6b42', [-0.36, 0.02, -0.08], [-0.04, 0.03, 0.05], 0.017, { n: 5 });
    k.box('#8fc0a0', -0.34, 0.04, -0.08, 0.14, 0.03, 0.08, { ry: 0.4 });
    k.bar('#8c6b42', [0.06, 0.02, 0.02], [0.42, 0.03, -0.09], 0.017, { n: 5 });
    k.bar('#dce8e6', [0.42, 0.03, -0.09], [0.54, 0.03, -0.13], 0.028, { n: 4, top: 0.002 });
  }),
  'lông tên': model((k) => {
    k.bar('#b89a66', [-0.22, 0, 0], [0.24, 0.02, 0], 0.012, { n: 5 });
    k.box('#e6f8f0', 0.08, 0.025, 0.025, 0.24, 0.016, 0.075, { ry: 0.12 });
    k.box('#8fd6b8', 0.08, 0.025, -0.025, 0.24, 0.016, 0.075, { ry: -0.12 });
  }),
  'cỏ chết': model((k) => {
    for (let i = 0; i < 15; i++) k.lump(['#0c0910', '#181020', '#24142d'][i % 3], cos(i * 2.4) * 0.17 * Math.sqrt(i), 0, sin(i * 2.4) * 0.13 * Math.sqrt(i), 0.2, 0.022, 0.16, { seed: i });
    for (let i = 0; i < 10; i++) k.bar('#3a3226', [cos(i * 2) * 0.5, 0, sin(i * 2) * 0.36], [cos(i * 2) * 0.64, 0.09, sin(i * 2) * 0.46], 0.012, { n: 4 });
  }),
  'bao tên': model((k) => {
    k.bar('#4b3524', [0, 0.1, 0], [0.62, 0.12, 0], 0.09);
    k.bar('#8fc0a0', [0.16, 0.11, 0], [0.24, 0.115, 0], 0.096);
    for (let i = 0; i < 4; i++) k.bar('#a98a5a', [0.55, 0.1 + i * 0.015, -0.05 + i * 0.03], [0.86 - i * 0.07, 0.14, -0.06 + i * 0.04], 0.012, { n: 4 });
    k.lump('#5a0f12', 0.2, 0.01, 0.08, 0.26, 0.02, 0.17);
  }),
  'giày trẻ con': model((k) => {      // chiếc giày da nhỏ dưới gò đất ở Chốt Gác Cũ
    k.box('#5a3926', 0, 0.06, 0, 0.14, 0.1, 0.26, { ry: 0.35 });
    k.box('#3e2618', 0, 0.015, 0, 0.15, 0.03, 0.28, { ry: 0.35 });
    k.box('#6d4731', -0.02, 0.13, -0.07, 0.12, 0.09, 0.11, { ry: 0.35 });
    k.lump('#9a7b5c', 0.01, 0.11, 0.02, 0.05, 0.02, 0.03);
  }),
  'tù và': model((k) => {      // tù và cong của orc / Taniel
    k.bar('#c8b68c', [-0.26, 0.04, 0], [-0.04, 0.09, 0.04], 0.032, { top: 0.052, n: 7 });
    k.bar('#a9966c', [-0.04, 0.09, 0.04], [0.22, 0.18, 0.02], 0.052, { top: 0.098, n: 7 });
    k.bar('#4a3822', [-0.06, 0.09, 0.04], [-0.01, 0.105, 0.035], 0.062, { n: 7 });
    k.bar('#2a2016', [0.21, 0.175, 0.02], [0.24, 0.19, 0.018], 0.104, { top: 0.09, n: 7 });
  }),
  'đá ném': model((k) => { k.lump('#7b7670', 0, 0.07, 0, 0.09, 0.075, 0.085, { rough: 0.7, seed: 3 }); }),
  'dây cung': model((k) => {
    k.bar('#d8d0b8', [-0.22, 0.02, 0], [0.22, 0.02, 0.04], 0.014, { n: 6 });
    k.lump('#6a1216', 0, 0.015, 0.02, 0.08, 0.018, 0.06);
  }),
  'cuộn sách': model((k) => {      // cuốn Hồ Sơ Y Thuật Cổ bọc bạc
    k.box('#b7c8c8', 0, 0.02, 0, 0.34, 0.04, 0.25, { ry: 0.1 });
    k.box('#ece2c4', 0, 0.045, 0, 0.3, 0.025, 0.22, { ry: 0.1 });
    k.box('#8fa6a6', 0, 0.06, 0, 0.05, 0.015, 0.24, { ry: 0.1 });
  }),
  'thư': model((k) => {
    k.box('#efe5ca', 0, 0, 0, 0.3, 0.016, 0.21, { ry: 0.25 });
    k.lump('#a8c4c4', 0.02, 0.018, 0, 0.036, 0.012, 0.036);
  }),
  'giấy vò': model((k) => {
    for (const [x, z, s] of [[0, 0, 1], [0.32, 0.2, 0.8], [-0.24, 0.3, 0.9], [0.5, -0.12, 0.7], [0.12, 0.5, 1], [-0.5, 0.06, 0.8], [0.72, 0.36, 0.9]]) {
      k.lump('#dfd5ba', x, 0.06 * s, z, 0.09 * s, 0.075 * s, 0.085 * s, { rough: 0.9, seed: x * 9 + 4 });
    }
  }),
  'áo trẻ': model((k) => {
    k.box('#8f394a', 0, 0, 0, 0.36, 0.03, 0.42, { ry: 0.2 });
    for (const e of [-1, 1]) k.box('#7a3040', e * 0.24, 0, -0.1, 0.2, 0.028, 0.14, { ry: 0.2 + e * 0.5 });
    k.lump('#3a1016', 0.05, 0.022, 0.08, 0.09, 0.015, 0.07);
  }),
  'rìu': model((k) => {
    k.bar('#6d4c2c', [-0.6, 0.05, 0], [0.42, 0.07, 0], 0.03);
    k.box('#949ba3', 0.42, 0.02, 0.1, 0.2, 0.05, 0.34);
    k.box('#4b1a18', 0.42, 0.045, 0.2, 0.18, 0.035, 0.12);
  }),
  'cây non': model((k) => {
    k.bar('#c9d8d8', [0, 0, 0], [0.03, 0.65, 0], 0.026, { top: 0.01 });
    for (let i = 0; i < 10; i++) {
      const y = 0.24 + i * 0.045, a = i * 2.4;
      k.bar('#c5d3d3', [0.01, y, 0], [cos(a) * 0.18, y + 0.08, sin(a) * 0.18], 0.009, { n: 4 });
      k.lump('#e8f6f5', cos(a) * 0.2, y + 0.09, sin(a) * 0.2, 0.058, 0.022, 0.038, { ry: a });
    }
  }),
  'tay nải': model((k) => {
    k.lump('#5d5040', 0, 0.2, 0, 0.26, 0.22, 0.2, { rough: 0.3 });
    k.lump('#4a3f33', 0, 0.43, 0, 0.07, 0.07, 0.06);
  }),
  'thảm nằm': model((k) => {      // tấm áo choàng / cỏ lót dưới người bị thương hoặc ngã
    k.lump('#2b3626', 0, 0.015, 0, 0.72, 0.024, 0.44, { n: 2, rough: 0.25, seed: 2 });
    k.lump('#394732', -0.25, 0.025, 0.06, 0.34, 0.022, 0.28, { n: 1, rough: 0.2 });
  }),
  'giường ký ức': model((k) => {
    k.box('plank', 0, -0.12, 0, 5.2, 0.14, 3.4, { grain: 1, t: 0.6 });
    k.box('beam', -0.3, 0, -0.5, 2.3, 0.4, 1.1, { grain: 1 });
    k.box('#cfc5ac', -0.3, 0.4, -0.5, 2.2, 0.14, 1);
    k.box('#efe8d6', -1.1, 0.52, -0.5, 0.5, 0.12, 0.7);
    k.box('#7a5a48', 0.1, 0.5, -0.5, 1.4, 0.08, 1.04);
    k.box('beam', -1.5, 0, -0.5, 0.12, 1, 1.1, { grain: 1 });
    k.box('beam', 0.95, 0, 0.5, 0.4, 0.42, 0.4, { grain: 1 });
  }),
  'bát cháo': model((k) => {
    k.lathe('#6d4c2c', 0, 0, 0, [[0.07, 0], [0.16, 0.05], [0.18, 0.12], [0.15, 0.12]], { n: 12 });
    k.lathe('#f2e7cc', 0, 0.09, 0, [[0.155, 0], [0, 0.01]], { n: 12, flat: 1 });
  }),
  'rễ ký ức': model((k) => {
    k.bar('log', [-2.4, 0.1, -0.3], [-0.6, 0.55, -0.4], 0.2);
    k.bar('log', [-0.6, 0.55, -0.4], [0.9, 0.5, -0.5], 0.17);
    k.bar('log', [0.9, 0.5, -0.5], [2.4, 0.05, -0.2], 0.13);
    k.lathe('#2c4228', 0, -0.05, 0, [[2.6, 0], [0, 0.03]], { n: 18, flat: 1 });
  }),
  'đèn dầu': model((k) => {
    k.lathe('#6b5230', 0, 0, 0, [[0.09, 0], [0.11, 0.05], [0.05, 0.09]], { n: 10 });
    k.lathe('#d8b068', 0, 0.09, 0, [[0.05, 0], [0.075, 0.08], [0.035, 0.18]], { n: 10 });
    k.bar('#4b3a22', [-0.08, 0.05, 0], [0, 0.34, 0], 0.011);
    k.bar('#4b3a22', [0.08, 0.05, 0], [0, 0.34, 0], 0.011);
  }),
  'đuốc orc': model((k) => {
    k.bar('log', [0, 0.7, 0], [0.05, 1.75, 0], 0.038);
    k.lump('#2b2018', 0.05, 1.73, 0, 0.08, 0.06, 0.08);
  }),
};

function memoryHalo(col = '255,212,140', tint = '#ffd48c') {
  const g = new THREE.Group();
  const floor = addPlane(7.2, 5.4, radialTex(col, 0.72), tint, 0.42);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02;
  const back = addPlane(8.6, 5.2, radialTex(col, 0.56), tint, 0.36);
  back.position.set(0, 1.8, -2.1);
  g.add(floor, back);
  g.userData.tick = (_dt, t) => {
    floor.material.opacity = 0.36 + 0.08 * sin(t * 1.4);
    back.material.opacity = 0.3 + 0.08 * sin(t * 1.1 + 1.2);
  };
  return g;
}

function emberShard(purple = false) {
  const g = new THREE.Group();
  const coreCol = purple ? '#c88cff' : '#ffe8a8';
  const glowCol = purple ? '185,90,255' : '255,190,95';
  const shard = light(coreCol, 0.065); shard.scale.set(0.75, 1.35, 0.75);
  const halo = addPlane(0.65, 0.65, radialTex(glowCol, 0.9), coreCol, 0.72);
  g.add(halo, shard);
  g.userData.tick = (_dt, t) => {
    const p = 0.88 + 0.16 * sin(t * 9.5);
    shard.scale.set(0.75 * p, 1.35 * p, 0.75 * p);
    halo.scale.setScalar(0.9 + 0.25 * sin(t * 6.4));
    halo.material.opacity = 0.55 + 0.2 * sin(t * 8.1);
  };
  return g;
}

export const PIECE3 = {
  ...PLAIN,
  'sa bàn': warMap,
  'mồi lửa': () => emberShard(false),
  'mồi lửa tím': () => emberShard(true),
  'hào quang ký ức': () => memoryHalo('255,210,132', '#ffd284'),
  'hào quang bạc': () => memoryHalo('170,245,230', '#aaf5e6'),
  'vũng máu': () => {
    const m = addPlane(1.15, 0.85, tex('hd2d/refugee_blood_pool.png'), '#c83434', 0.92);
    m.material.blending = THREE.NormalBlending; m.material.depthWrite = false;
    m.rotation.x = -Math.PI / 2; m.position.y = 0.025;
    return m;
  },
  'đèn dầu': () => {
    const g = new THREE.Group(); g.add(PLAIN['đèn dầu']());
    const f = makeFlame(0.18, 0.28, '#ffb648', '#fff8cc', Math.random() * 6);
    f.position.set(0, 0.14, 0.02); g.add(f);
    g.userData.tick = f.userData.tick;
    return g;
  },
  'đuốc orc': () => {
    const g = new THREE.Group(); g.add(PLAIN['đuốc orc']());
    const f = makeFlame(0.36, 0.62, '#ff7d26', '#ffe492', Math.random() * 9);
    f.position.set(0.05, 1.76, 0.02); g.add(f);
    g.userData.tick = f.userData.tick;
    return g;
  },
};
