// Tệp bản đồ kèm game, ch1.bin.gz: JSON của bản đồ, trong đó các dãy số nguyên dài (đất, đồi) tách ra ghi theo cột, mỗi số là hiệu với số ngay trên nó.
// Bố cục: độ dài phần JSON (4 byte), JSON, rồi các dãy số; trong JSON chỗ của dãy số là {$: [số cột, số hàng]}, theo đúng thứ tự.
const LONG = 400, COLS = { run: 7, a: 6, mesa: 4, hills: 5, relief: 1038 };

export function encode(d) {
  const out = [], put = (v) => { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { out.push((v % 128) + 128); v = Math.floor(v / 128); } out.push(v); };
  const text = JSON.stringify(d, (k, l) => {
    const w = COLS[k];
    if (!w || !Array.isArray(l) || l.length < LONG || l.length % w || !l.every(Number.isSafeInteger)) return l;
    for (let c = 0; c < w; c++) for (let i = c, last = 0; i < l.length; i += w) { put(l[i] - last); last = l[i]; }
    return { $: [w, l.length / w] };
  });
  const head = new TextEncoder().encode(text), all = new Uint8Array(4 + head.length + out.length);
  new DataView(all.buffer).setUint32(0, head.length, true);
  all.set(head, 4); all.set(out, 4 + head.length);
  return all;
}

export function decode(buf) {
  const all = new Uint8Array(buf), size = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
  let p = 4 + size;
  const list = ([w, rows], k) => {
    const l = new Float64Array(w * rows);
    for (let c = 0; c < w; c++) for (let i = c, last = 0; i < l.length; i += w) {
      let b = all[p++], v = b & 127;
      for (let k = 128; b > 127; k *= 128) { b = all[p++]; v += (b & 127) * k; }
      l[i] = last += v % 2 ? -(v + 1) / 2 : v / 2;
    }
    return k === 'run' || k === 'hills' ? l : Array.from(l);      // dãy đất dài nhất, chỉ đọc một lần; dãy khác còn phải ghi lại ra JSON
  };
  // mở theo đúng thứ tự đã ghi: JSON.stringify đi từ trên xuống, từ ngoài vào trong
  const walk = (o) => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object') { if (v.$) o[k] = list(v.$, k); else walk(v); } } return o; };
  return walk(JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + size))));
}
