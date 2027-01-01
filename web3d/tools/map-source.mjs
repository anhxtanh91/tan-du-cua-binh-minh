// Bản đồ chung của game: public/map/ch1.json.gz (F2 bấm Lưu thì tự đẩy file này lên, src/map/publish.js), hoặc public/map/ch1.json nếu chưa có file nén.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const at = (dir) => [join(dir, 'map/ch1.json.gz'), join(dir, 'map/ch1.json')];
export function readMap(pub) {
  const [gz, json] = at(pub);
  if (existsSync(gz) && existsSync(json)) throw new Error('public/map có cả ch1.json lẫn ch1.json.gz: chỉ giữ một file, giải nén ch1.json.gz ra để sửa rồi xoá nó');
  return JSON.parse(existsSync(gz) ? gunzipSync(readFileSync(gz)) : readFileSync(json));
}
