// Chỗ nào mặt đất gốc phải nhường: mỗi mảng lưới 8 m có đất đã sửa giữ một trang 16 x 16 điểm trong tấm uDig, bảng uDigPage cho biết mảng nào dùng trang nào.
// Nhờ vậy bản đồ rộng bao nhiêu cũng chỉ tốn bộ nhớ theo số mảng đang dựng quanh người chơi.
import * as THREE from 'three';
import { shared } from '../materials.js';

const S = 16, ACROSS = 128, DOWN = 64, W = S * ACROSS, H = S * DOWN;
const half = THREE.DataUtils.toHalfFloat, BIG = half(99);
export const KEEP = 0, CUT = 1;           // trang dùng chung: giữ hết, bỏ hết

/** Tấm ảnh dữ liệu sửa từng mẩu: patch(đầu, số lượng). Lần đầu phải gửi trọn tấm sang card đồ hoạ, sau đó mới gửi riêng mẩu vừa sửa. */
export function partial(t) {
  let sent = false;
  t.onUpdate = () => { sent = true; };
  t.patch = (k, n) => { if (sent) t.addUpdateRange(k, n); t.needsUpdate = true; };
  t.needsUpdate = true;
  return t;
}

export class DigMask {
  /** Khung [x0, z0, x1, z1] tính bằng mảng lưới; size: cạnh một mảng (m); base(cx, cz): trang lúc mảng còn nguyên; edge: [cx, cột] cột ô luôn bỏ của một dãy mảng. */
  constructor([x0, z0, x1, z1], size, base) {
    Object.assign(this, { x0, z0, w: x1 - x0, h: z1 - z0, base, own: new Map(), gone: new Set(), spare: [], next: 3 });
    this.data = new Uint16Array(W * H * 4);
    this.page = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < S * S; i++) this.put(CUT, i % S, (i / S) | 0, 2, 0);
    for (let cz = z0; cz < z1; cz++) for (let cx = x0; cx < x1; cx++) this.page[((cz - z0) * this.w + cx - x0) * 4] = base(cx, cz);
    this.tex = new THREE.DataTexture(this.data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    this.map = new THREE.DataTexture(this.page, this.w, this.h, THREE.RGBAFormat, THREE.UnsignedByteType);
    for (const t of [this.tex, this.map]) partial(t);
    shared.uDig.value = this.tex; shared.uDigPage.value = this.map;
    shared.uDigRect.value.set(x0 * size, z0 * size, this.w, this.h);
  }
  inside(cx, cz) { return cx >= this.x0 && cz >= this.z0 && cx < this.x0 + this.w && cz < this.z0 + this.h; }
  put(n, i, j, r, g, b) {
    const k = ((((n / ACROSS) | 0) * S + j) * W + (n % ACROSS) * S + i) * 4;
    this.data[k] = half(r); this.data[k + 1] = half(g); this.data[k + 2] = b === undefined ? BIG : half(b);
  }
  point(cx, cz, n) {
    const k = ((cz - this.z0) * this.w + cx - this.x0) * 4;
    this.page[k] = n & 255; this.page[k + 1] = n >> 8;
    this.map.patch(k, 4);
  }
  /** Mở trang riêng, trắng, cho mảng (cx, cz); trả về hàm ghi (i, j, r, g, b) hoặc null nếu ngoài khung. */
  open(cx, cz) {
    if (!this.inside(cx, cz)) return null;
    const id = cz * 65536 + cx;
    let n = this.own.get(id);
    if (n === undefined) {
      n = this.spare.pop() ?? (this.next < ACROSS * DOWN ? this.next++ : -1);
      if (n < 0) return null;
      this.gone.delete(id); this.own.set(id, n); this.point(cx, cz, n);
    }
    for (let j = 0; j < S; j++) { const k = ((((n / ACROSS) | 0) * S + j) * W + (n % ACROSS) * S) * 4; this.data.fill(0, k, k + S * 4); this.tex.patch(k, S * 4); }
    return (i, j, r, g, b) => this.put(n, i, j, r, g, b);
  }
  /** Bỏ hẳn đất gốc của cả mảng mà không tốn trang nào. */
  cut(cx, cz) {
    if (!this.inside(cx, cz)) return;
    this.close(cx, cz); this.gone.add(cz * 65536 + cx); this.point(cx, cz, CUT);
  }
  /** Trả trang: mảng về lại như lúc còn nguyên. */
  close(cx, cz) {
    const id = cz * 65536 + cx, n = this.own.get(id);
    if (n === undefined && !this.gone.delete(id)) return;
    if (n !== undefined) { this.own.delete(id); this.spare.push(n); }
    this.point(cx, cz, this.base(cx, cz));
  }
}
