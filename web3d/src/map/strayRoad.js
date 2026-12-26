// Nét đường cũ ở bờ biển nam, vẽ hồi đất còn rộng hơn: sau khi thu đất lại thì nó chạy tuốt ra biển. Bỏ một lần cho mỗi bản đồ lưu từ trước (chưa có khoá `beach`).
import { CELL } from './terrain.js';
import { seaside } from './south.js';

const X = [590, 728], Z = [100, 170], DRY = -3;        // khung của nét đường (m); giữ lại phần còn cách mép nước 3 m trên cỏ

/** d: bản đồ đã mở gói. Trả về bản không còn nét đường ngoài biển; bờ và đáy biển ở đó trở về như có sẵn. */
export function dropStray(d) {
  const a = d.terrain?.a;
  if (!a) return d;
  const keep = [];
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL;
    if (x > X[0] && x < X[1] && z > Z[0] && z < Z[1] && seaside(x, z) > DRY) continue;
    for (let k = 0; k < 6; k++) keep.push(a[i + k]);
  }
  return keep.length === a.length ? d : { ...d, terrain: { ...d.terrain, a: keep } };
}
