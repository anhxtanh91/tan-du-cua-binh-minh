// Nhìn từ xa hay từ rất cao: mặt đất đã sửa (đường, sông, bãi, biển) vẽ bằng một tấm ảnh phẳng 2 m một điểm.
// Mảng lưới nào terrain.js đang dựng thật thì tấm ảnh chừa chỗ đó ra.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { Carpet } from './carpet.js';
import { tex } from '../materials.js';
import { partial } from './digmask.js';
import { BEACH, SEA } from './sea.js';

const N = 4, STEP = 4;             // điểm mỗi cạnh của một mảng 8 m, số ô lưới mỗi điểm
const RIVER = [80, 142, 146], SHALLOW = [62, 134, 138], DEEP = [34, 106, 128];
const lin = (c) => `vec3(${new THREE.Color().setRGB(...c.map((v) => v / 255), THREE.SRGBColorSpace).toArray().map((v) => v.toFixed(4)).join(', ')})`;
/** Lúc chụp bản đồ (uChart), nước dựng thật ở gần mang đúng màu của tấm ảnh nhìn xa. fresh: 1 là sông, 0 là biển; shore: cách bờ (m). */
export const chartWater = (fresh, shore) => `if (uChart > 0.5) { diffuseColor = vec4(mix(mix(${lin(SHALLOW)}, ${lin(DEEP)}, clamp((${shore} - ${BEACH.toFixed(2)}) / 4.0, 0.0, 1.0)), ${lin(RIVER)}, ${fresh}), 1.0); gSoi = 0.0; }`;

/** 0 ở mép nước, 1 ở chỗ nước đã thẫm màu. */
const depth = (e) => Math.min(1, (e.q - BEACH) / 4);
/** Màu trung bình (sRGB) của một ảnh lát. */
function average(path) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = c.height = 16;
  const img = tex(path).image ?? tex(path, true).image;
  if (!img) return [90, 100, 60];
  g.drawImage(img, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 256;
  return s;
}

export class Overview {
  /** Khung [x0, z0, x1, z1] tính bằng mảng lưới 8 m; soils: ảnh của từng chất liệu, 0 là cỏ. */
  constructor(group, [x0, z0, x1, z1], soils) {
    Object.assign(this, { x0, z0, w: (x1 - x0) * N, h: (z1 - z0) * N });
    this.soil = soils.map(average);
    this.data = new Uint8Array(this.w * this.h * 4);
    const g = this.soil[0].map(Math.round);
    for (let i = 0; i < this.data.length; i += 4) { this.data[i] = g[0]; this.data[i + 1] = g[1]; this.data[i + 2] = g[2]; }
    const t = this.tex = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; partial(t);
    const X = x0 * 8, Z = z0 * 8, W = (x1 - x0) * 8, H = (z1 - z0) * 8;
    const m = { material: customLambert(
      { tFar: { value: t }, uBox: { value: new THREE.Vector4(X, Z, W, H) } },
      'vec4 far = texture2D(tFar, (vWpos.xz - uBox.xy) / uBox.zw); if (far.a < 0.02) discard; far.rgb = mix(far.rgb, vec3(.075, .055, .036), smoothstep(.6, .8, length(vBend.xy))); diffuseColor = vec4(far.rgb * forest_shadow(vWpos.xz), min(1., far.a * 2.));', { transparent: true }) };
    m.material.depthWrite = false; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -4;
    // mảng chìm trọn dưới biển thì vẽ ở đúng mực nước, để cầu tàu và thuyền không bị che: 0 là không có, sáng dần theo độ sâu
    this.wet = new Uint8Array(this.w * this.h);
    const s = this.sea = new THREE.DataTexture(this.wet, this.w, this.h, THREE.RedFormat, THREE.UnsignedByteType);
    s.minFilter = s.magFilter = THREE.NearestFilter; s.unpackAlignment = 1; partial(s);
    const srgb = (c) => new THREE.Color().setRGB(...c.map((v) => v / 255), THREE.SRGBColorSpace);
    const o = customLambert({ tSea: { value: s }, uBox: { value: new THREE.Vector4(X, Z, W, H) }, uLow: { value: srgb(SHALLOW) }, uDeep: { value: srgb(DEEP) } },
      'float s = texture2D(tSea, (vWpos.xz - uBox.xy) / uBox.zw).r; if (s < 0.15) discard; diffuseColor = vec4(mix(uLow, uDeep, clamp((s - 0.35) / 0.65, 0., 1.)), 1.);');
    // tấm đất cao hơn tấm biển 1,3 m, nhìn chếch thấy khe hở dưới mép bờ: lót một nền màu nước ở dưới cùng để khe không trắng
    const under = customLambert({ uDeep: { value: srgb(DEEP) } }, 'diffuseColor = vec4(uDeep, 1.);');
    for (const [y, q] of [[-7, under], [0.04, m.material], [-SEA - 0.06, o]]) new Carpet(group, [X, Z, X + W, Z + H], y, q, { look: (q) => { q.renderOrder = -2; } });
  }
  /** Vẽ mảng (cx, cz) theo các đỉnh của T; on = false: chừa trống vì ở đó có lưới thật; deep: cả mảng nằm dưới biển. */
  paint(T, cx, cz, on = true, deep = false) {
    const X = (cx - this.x0) * N, Z = (cz - this.z0) * N;
    if (X < 0 || Z < 0 || X >= this.w || Z >= this.h) return;
    for (let j = 0; j < N; j++) {
      const row = ((Z + j) * this.w + X) * 4;
      for (let i = 0; i < N; i++) {
        const e = deep && T.at(cx * 16 + i * STEP + 2, cz * 16 + j * STEP + 2);
        this.wet[row / 4 + i] = e ? 90 + 165 * depth(e) : 0;
        const c = on && !deep ? this.colour(T, cx * 16 + i * STEP, cz * 16 + j * STEP) : null, k = row + i * 4;
        if (c) { this.data[k] = c[0]; this.data[k + 1] = c[1]; this.data[k + 2] = c[2]; }
        this.data[k + 3] = c ? c[3] * 255 : 0;
      }
      this.tex.patch(row, N * 4); this.sea.patch(row, N * 4);      // three.js luôn tính 4 số một điểm, kể cả với ảnh một kênh
    }
  }
  colour(T, ix, iz) {
    let r = 0, g = 0, b = 0, a = 0;
    const add = (c, k) => { r += c[0] * k; g += c[1] * k; b += c[2] * k; a += k; };
    for (const [u, w] of [[1, 1], [3, 1], [1, 3], [3, 3]]) {
      const e = T.at(ix + u, iz + w);
      if (!e) continue;
      if (e.q !== undefined && e.q > BEACH) { if (e === T.open && T.offshore(ix, iz) && T.vast(ix >> 4, iz >> 4)) continue; const t = depth(e); add(SHALLOW.map((v, i) => v + (DEEP[i] - v) * t), 1); } else if (e.w) add(RIVER, 1);
      else {
        let k = 0;
        for (let i = 1; i < e.p.length; i++) if (e.p[i]) { add(this.soil[i], e.p[i]); k += e.p[i]; }
        if (k < 1 && T.loose(ix, iz) && !T.paved?.((ix + u) * 0.5, (iz + w) * 0.5)) add(this.soil[0], 1 - k);      // chỗ không có đất gốc bên dưới thì cỏ cũng phải vẽ; trong thành phố đã có nền của nó
      }
    }
    return a > 0.05 ? [r / a, g / a, b / a, Math.min(1, a / 4)] : null;
  }
}
