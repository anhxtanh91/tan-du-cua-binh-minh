// Tượng tạc sẵn (public/map/statues.bin, sinh từ tools/bake-statues.mjs): giải nén rồi đưa vào bộ dựng như mọi khối khác.
import * as THREE from 'three';

let data = null, head = null;
let once = null;
/** Tải một lần cho mọi nơi có tượng. */
export const loadStatues = () => once ??= fetchAll().catch((e) => { once = null; throw e; });
async function fetchAll() {
  const r = await fetch('map/statues.bin');
  if (!r.ok) throw new Error('thiếu map/statues.bin');
  data = await r.arrayBuffer();
  const n = new DataView(data).getUint32(0, true);
  head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n)));
  head.at = 4 + n;
}
/** Đặt bức tượng id vào gốc hiện thời của k; T là màu nhân chung. */
export function statue(k, id, T = [1, 1, 1]) {
  for (const { n, f, lo, size, pos, nor, col, idx } of head[id]) {
    const P = new Uint16Array(data, head.at + pos, n * 3), N = new Int8Array(data, head.at + nor, n * 3), C = new Uint8Array(data, head.at + col, n * 3), F = new Uint16Array(data, head.at + idx, f);
    const p = new Float32Array(f * 3), m = new Float32Array(f * 3), uv = new Float32Array(f * 2);
    for (let i = 0; i < f; i++) for (let q = 0; q < 3; q++) { p[i * 3 + q] = lo[q] + (P[F[i] * 3 + q] / 65535) * size[q]; m[i * 3 + q] = N[F[i] * 3 + q] / 127; }
    // vân đá trải theo mặt chiếu gần nhất của từng tam giác
    for (let i = 0; i < f; i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => Math.abs(m[i * 3 + q] + m[i * 3 + 3 + q] + m[i * 3 + 6 + q])), u = a > b && a > c ? 2 : 0, v = b >= a && b > c ? 2 : 1;
      for (let j = i; j < i + 3; j++) { uv[j * 2] = p[j * 3 + u] / 1.4; uv[j * 2 + 1] = p[j * 3 + v] / 1.4; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    let i = 0;
    k.add('đá tượng', g, () => { const v = F[i++] * 3; return T.map((t, q) => (t * C[v + q]) / 200); });
  }
}
