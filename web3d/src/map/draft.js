// Bản nháp của chế độ xây dựng, cất trong IndexedDB (`tdbm`, kho `map`). Cả bản đồ dài hơn 30 triệu ký tự, ghi lại hết sau mỗi nét vẽ thì game đứng hình mấy giây.
// Vì vậy chia thành mảnh: phần đầu (mọi thứ ngắn) ở khoá DRAFT, còn đất, đồi theo từng dải ngang và cao độ theo từng khúc ở các khoá `DRAFT/…`. Mỗi lần lưu chỉ ghi
// phần đầu và những mảnh vừa đổi, làm từng chút một để khung hình không khựng; mọi mảnh ghi trong cùng một lượt nên không bao giờ có bản nháp nửa cũ nửa mới.
import { COL, ROW } from './gridkey.js';
import { pack } from './pack.js';
import { relief } from './relief.js';
import { vertex } from './terrain.js';

export const DRAFT = 'tdbm_map_ch1';
const range = () => IDBKeyRange.bound(`${DRAFT}/`, `${DRAFT}/\uffff`);
const SLICE = 5;                                     // mỗi khung hình làm chừng này mili giây
const CUTS = 16;                                     // cao độ chia mấy khúc

/** f(kho, xong) chạy trong một lượt đọc hay ghi; gọi xong(v) để trả v về khi lượt ấy kết thúc. */
const turn = (mode, f) => new Promise((ok, bad) => {
  const r = indexedDB.open('tdbm', 1);
  let out;
  r.onupgradeneeded = () => r.result.createObjectStore('map');
  r.onerror = () => bad(r.error);
  r.onsuccess = () => {
    const t = r.result.transaction('map', mode);
    t.oncomplete = () => { r.result.close(); ok(out); };
    t.onerror = t.onabort = () => { r.result.close(); bad(t.error); };
    f(t.objectStore('map'), (v) => { out = v; });
  };
});
/** f(kho): một thao tác đọc hay ghi. */
export const box = (mode, f) => turn(mode, (o, done) => { const q = f(o); q.onsuccess = () => done(q.result); });

/** Ghép các mảnh lại thành bản đồ. keys, texts: tên và chữ của từng mảnh. */
export function join(head, keys, texts) {
  const d = JSON.parse(head), all = { t: [], h: [], r: [] };
  keys.forEach((k, i) => { const to = all[k[DRAFT.length + 1]]; for (const v of JSON.parse(`[${texts[i]}]`)) to.push(v); });
  d.terrain.run = all.t; d.hills = all.h;
  if (d.relief) d.relief.relief = all.r;
  return d;
}
const load = () => turn('readonly', (o, done) => {
  const q = o.get(DRAFT);
  q.onsuccess = () => {
    const s = q.result;
    if (!s?.parts) { done(s ? { s } : null); return; }
    const a = o.getAllKeys(range()), b = o.getAll(range());
    b.onsuccess = () => done({ head: s.head, keys: a.result, texts: b.result });
  };
});
/** {d: bản đồ, text: các đoạn chữ để nhận ra bản nào} hoặc null. */
export async function read() {
  const got = await load();
  if (!got) return null;
  return got.s ? { d: JSON.parse(got.s), text: [got.s] } : { d: join(got.head, got.keys, got.texts), text: [got.head, ...got.texts] };
}
/** Bản nháp đang cất, viết thành các đoạn chữ nối lại là một file bản đồ như "Tải bản đồ về", mà không phải dựng lại cả bản đồ trong bộ nhớ. */
export async function file() {
  const got = await load();
  if (!got) return null;
  if (got.s) return [got.s];
  const d = JSON.parse(got.head), out = [], list = (c) => { const l = got.texts.filter((_, i) => got.keys[i][DRAFT.length + 1] === c); return l.flatMap((t, i) => (i ? [',', t] : [t])); };
  d.terrain.run = '@t'; d.hills = '@h'; if (d.relief) d.relief.relief = '@r';
  for (const s of JSON.stringify(d).split(/("@[thr]")/)) if (/^"@[thr]"$/.test(s)) out.push('[', ...list(s[2]), ']'); else out.push(s);
  return out;
}

/** Một dải đất: 16 hàng đỉnh của hàng mảng lưới j, thành các đoạn như `run` trong pack.js. */
function land(T, j) {
  const row = T.v.rows[j], out = [];
  if (!row) return '';
  const at = [], own = T.native.rows[j];
  for (let i = 0; i < 1024; i++) if (row[i]) at.push(i);
  for (let w = 0; w < 16; w++) {
    let last = -9, was = null, q = null, head = 0;
    for (const i of at) {
      const p = row[i], o = own?.[i];
      for (let u = 0; u < 16; u++) {
        const e = p[w * 16 + u];
        if (e === undefined || (o && o[w * 16 + u] === e)) continue;
        const ix = i * 16 + u, v = e === was ? q : vertex(e);
        if (ix === last + 1 && (v === q || v.every((n, c) => n === q[c]))) out[head + 2]++;
        else { head = out.length; out.push(j * 16 + w - ROW, ix - COL, 1, ...v); }
        last = ix; was = e; q = v;
      }
    }
  }
  return out.join();
}

export class Draft {
  constructor(map) { this.map = map; this.token = null; this.next = null; this.busy = null; /* bản đồ vừa nạp lại từ đầu */ this.fresh = true; }
  /** Lưu. Đang lưu dở thì xếp hàng một lượt nữa. Trả về true, hoặc false nếu trình duyệt không cho. */
  save() {
    return this.next ??= (this.busy ?? Promise.resolve()).then(() => { this.next = null; return this.busy = this.write(); });
  }
  async write() {
    const { terrain: T } = this.map, M = T.mesa, token = `${Date.now()} ${Math.random()}`;
    let rows = [], tiles = [], tall = null;
    const fresh = this.fresh; this.fresh = false;
    try {
      // bản đang cất không phải do lượt trước của mình ghi (mới mở game, hay một thẻ khác vừa ghi): ghi lại từ đầu
      const had = await box('readonly', (o) => o.get(DRAFT)), all = fresh || !this.token || had?.parts !== this.token;
      rows = [...T.v.touched]; T.v.touched.clear();
      tiles = [...M.touched]; M.touched.clear();
      if (all) { rows = T.v.rows.flatMap((r, j) => (r ? [j] : [])); tiles = [...new Set([...M.tiles.values()].map((t) => t.j))]; }
      let t0 = performance.now();
      const parts = [], put = async (k, s) => { parts.push([`${DRAFT}/${k}`, s]); if (performance.now() - t0 > SLICE) { await new Promise((r) => setTimeout(r, 8)); t0 = performance.now(); } };
      for (const j of rows) await put(`t${String(j).padStart(4, '0')}`, land(T, j));
      for (const j of tiles) await put(`h${String(j + 5000).padStart(4, '0')}`, M.rowText(j));
      if (relief.on && (all || this.tall !== relief.version)) { tall = relief.version; for (let c = 0; c < CUTS; c++) await put(`r${String(c).padStart(2, '0')}`, relief.text(c, CUTS)); }
      const head = JSON.stringify(pack(this.map.toJSON(true)));
      await turn('readwrite', (o) => {
        if (all) o.delete(range());
        let n = 0;
        const step = () => {      // ghi nối đuôi từng mảnh, không dồn hết vào một khung hình
          if (n === parts.length) { o.put({ parts: token, head }, DRAFT); return; }
          const [k, s] = parts[n++];
          (s ? o.put(s, k) : o.delete(k)).onsuccess = step;
        };
        step();
      });
      this.token = token; if (tall !== null) this.tall = tall;
      try { localStorage.removeItem(DRAFT); } catch { /* không có bản cũ */ }
      return true;
    } catch (e) {
      console.warn('không lưu được bản nháp', e);
      this.token = null;      // lần sau ghi lại từ đầu
      return false;
    }
  }
}
