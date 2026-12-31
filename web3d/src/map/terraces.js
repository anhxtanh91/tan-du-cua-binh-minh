// Mặt bằng rộng ở cốt 1, 2, 3 tầng đồi: chừng nửa số khu của rings.js được nâng trọn cả khu, nhà cửa, đường sá, thành phố bên trong lên theo. Vài khu cạnh nhau có thể chung một mặt bằng.
// Ranh khu lúc đó là vách đứng thay cho dải đồi, chỗ đường và lối vào đi qua là dốc thoải. highland.js gọi một lần sau khi nặn xong hình thế chung; sửa tiếp bằng cọ "Cao độ" của F2.
// Một, hai tầng thấp hơn một bậc của đất: ô ở trên mang bậc n + 1, phần bù của bậc ấy (relief.js, U và V) hạ nó xuống đúng số tầng.
import { nearest, clamp, hash, noise, soft } from './field.js';
import { TIGHT, climb, grain, lobe, room } from './ledges.js';
import { PLANS } from './towns.js';
import { H, STEP, TALL, TIER, W, W2, X0, Z0 } from './relief.js';

const N = W * H, near = (on) => nearest(on, W, H, STEP);
/** Tỉ lệ khu không có nhà, cụm nhà được nâng; mỗi mặt bằng gồm nhiều nhất chừng này khu. */
const SHARE = 0.42, LIVED = 0.9, MOST = 4;
const HOME = /nhà|quán|cối xay/, LIGHT = /^spr:|^người:|^rào:|cây đổ|đá tảng|\/(pine|tree)|^Frontier|^PeacehavenWoods|^đảo:/;

const X = (k) => X0 + (k % W) * STEP, Z = (k) => Z0 + Math.floor(k / W) * STEP;
const at = (x, z) => clamp(Math.round((z - Z0) / STEP), 0, H - 1) * W + clamp(Math.round((x - X0) / STEP), 0, W - 1);
const around = (x, z, r, f) => { for (let j = Math.max(0, Math.ceil((z - r - Z0) / STEP)); j <= Math.min(H - 1, (z + r - Z0) / STEP); j++) for (let i = Math.max(0, Math.ceil((x - r - X0) / STEP)); i <= Math.min(W - 1, (x + r - X0) / STEP); i++) f(j * W + i, Math.hypot(X0 + i * STEP - x, Z0 + j * STEP - z)); };

/**
 * Thành phố, cụm nhà: mỗi nơi một khu riêng, san phẳng quanh nó cho đủ chỗ. Gọi trước ledges.js để khấc lượn vòng ngoài xóm chứ không cắt qua sân.
 * Trả về lab: khu của từng ô, lev: cốt từng khu, lived: khu có nhà và số nhà, yard(k): ô nằm trong xóm.
 */
export function yards(out, L, d, { ban, stay }) {
  const lab = Int32Array.from({ length: N }, (_, k) => L.lab[2 * Math.floor(k / W) * W2 + 2 * (k % W)]), lev = [...L.lev], solid = (d.objects ?? []).filter((o) => !LIGHT.test(o.p));
  const hard = near((k) => ban(k) || stay(k)).d, isle = (x, z, dist, r) => {
    const id = lev.length; lev.push(Math.round(out[at(x, z)]));
    around(x, z, r, (k) => {
      const e = dist(X(k), Z(k));
      if (e > 62 || ban(k) || stay(k)) return;
      out[k] += (lev[id] - out[k]) * (1 - soft(35, 62, e)) * soft(5, 20, hard[k]);
      if (e < 32 && hard[k] > 8) lab[k] = id;
    });
    return id;
  }, lived = new Map();
  for (const t of d.towns ?? []) { const { A, B, edge, clear } = PLANS[t.id]; if (!stay(at(t.x, t.z))) lived.set(isle(t.x, t.z, (x, z) => edge(t.x - x, z - t.z) - Math.min(clear, 12), Math.hypot(A, B) + 90), 100); }
  const homes = solid.filter((o) => HOME.test(o.p)), met = new Set();
  for (const h of homes) {
    if (met.has(h)) continue;
    const l = [h]; met.add(h);
    for (let q = 0; q < l.length; q++) for (const o of homes) if (!met.has(o) && Math.hypot(o.x - l[q].x, o.z - l[q].z) < 34) { met.add(o); l.push(o); }
    const cx = l.reduce((v, o) => v + o.x, 0) / l.length, cz = l.reduce((v, o) => v + o.z, 0) / l.length;
    const yard = solid.filter((o) => !HOME.test(o.p) && !/cầu/.test(o.p) && l.some((h) => Math.hypot(o.x - h.x, o.z - h.z) < 30));      // đồ quanh sân cũng phải nằm trọn bên trong
    lived.set(isle(cx, cz, (x, z) => Math.min(...l.map((o) => Math.hypot(o.x - x, o.z - z) - 4), ...yard.map((o) => Math.hypot(o.x - x, o.z - z) + (/ruộng/.test(o.p) ? 6 : 14))), 150), l.length);
  }
  return { lab, lev, lived, solid, homes, yard: (k) => lab[k] >= L.lev.length };
}

/**
 * out: bậc của từng ô (sửa tại chỗ), L: kết quả của layout() (rings.js), ground: kết quả của yards(), ban(k): ô không đắp được (biển, nước, núi), stay(k): ô phải đứng nguyên cốt, kéo theo cả khu của nó (sân đua, đồng cỏ, mỏm, làng cũ), way(k): ô đường.
 * Trả về list [{n số tầng, area, homes, x, z}], S: cách mép (m, dương là ở trên, -99: xa mọi mặt bằng), tier: số tầng, E: kiểu vách (relief.js), U, V: phần bù (m).
 */
export function terraces(out, L, ground, d, { ban, stay, way, extra = [] }) {
  const { lab, lev, lived, solid, homes } = ground;

  // ------------------------------------------------ khu nào lên cốt nào
  const M = lev.length, fixed = new Uint8Array(M), area = new Float64Array(M), next = Array.from({ length: M }, () => new Set()), flat = (k) => !ban(k) && Math.abs(out[k] - lev[lab[k]]) < 0.03;
  for (let k = 0; k < N; k++) { const a = lab[k]; if (!a) continue; if (stay(k)) fixed[a] = 1; if (flat(k)) area[a]++; for (const o of [1, W, W + 1, W - 1]) { const b = lab[k + o]; if (b && b !== a) { next[a].add(b); next[b].add(a); } } }
  const group = new Int32Array(M), list = [null], rank = Array.from({ length: M }, (_, a) => a).filter((a) => a && !fixed[a] && area[a] > (lived.has(a) ? 60 : 150)).sort((a, b) => (lived.get(b) ?? 0) - (lived.get(a) ?? 0) || hash(a, 1, 81) - hash(b, 1, 81));
  let turn = 0;
  for (const a of rank) {
    if (hash(a, 2, 81) > (lived.get(a) > 9 ? 1 : lived.has(a) ? LIVED : SHARE)) continue;
    // hai khu cùng bậc đứng cạnh nhau mà khác số tầng thì không có chỗ cho vách: chung một mặt bằng, không thì thôi
    const by = new Set([...next[a]].filter((b) => lev[b] === lev[a] && group[b]).map((b) => group[b]));
    if (by.size > 1) continue;
    const [g] = by;
    if (g && list[g].khu >= MOST) continue;
    if (g) { group[a] = g; list[g].khu++; list[g].homes += lived.get(a) ?? 0; } else { group[a] = list.length; list.push({ n: [2, 1, 3][turn++ % 3], khu: 1, lev: lev[a], homes: lived.get(a) ?? 0, area: 0, x: 0, z: 0 }); }
  }

  // ------------------------------------------------ mép: theo ranh khu, lùi vào chỗ đất không bằng, tránh cắt ngang nhà
  const own = (k) => group[lab[k]], lane = near(way).d, edge = near((k) => { const i = k % W, a = own(k); return (i < W - 1 && own(k + 1) !== a) || (k < N - W && own(k + W) !== a) || (i && own(k - 1) !== a) || (k >= W && own(k - W) !== a); }).d, no = near((k) => !own(k) ? false : !flat(k)).d;
  const S = new Float32Array(N).fill(-99), top = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (own(k)) S[k] = Math.min(edge[k] - 1.5 - 5 * noise(X(k), Z(k), 23, 82), no[k] - 11 + 3 * noise(X(k), Z(k), 17, 83));
  const spots = [...solid.map((o) => ({ x: o.x, z: o.z, r: (/ruộng/.test(o.p) ? 12 : HOME.test(o.p) ? 7 : 4) * Math.max(1, o.s ?? 1), home: HOME.test(o.p) })), ...(d.spawns ?? []).map((o) => ({ x: o.x, z: o.z, r: 5 }))];
  // nhà đã nằm trọn bên trong thì các nét sửa dưới đây không được đụng tới chỗ của nó
  const first = S.slice(), safe = spots.filter((o) => { if (!o.home) return false; let lo = 99; around(o.x, o.z, o.r + 2, (c) => { lo = Math.min(lo, S[c]); }); return lo > 2; }), whole = new Set(safe);
  for (const turn of [0, 1]) for (const o of spots) {
    const k = at(o.x, o.z), s = S[k];
    if (s < -90 || s > o.r + 3) continue;
    const up = no[k] > o.r + 6 && s > -4 && !turn;      // lần đầu nới mép ra ôm lấy vật; vẫn vướng thì lùi mép về phía trong
    around(o.x, o.z, o.r + 8, (c, e) => { if (own(c) === own(k)) S[c] = up ? Math.max(S[c], Math.min(o.r + 5 - e, no[c] - 5, edge[c] + 1)) : Math.min(S[c], e - o.r - 5); });
  }
  for (const o of spots) if (o.home && !whole.has(o)) {      // nhà vẫn còn vướng vì mép thuộc khu khác: hạ cả chỗ ấy xuống
    let lo = 99, hi = -99; around(o.x, o.z, o.r + 2, (c) => { lo = Math.min(lo, S[c]); hi = Math.max(hi, S[c]); });
    if (lo < 2 && hi > 0) around(o.x, o.z, o.r + 8, (c, e) => { S[c] = Math.min(S[c], e - o.r - 5); });
  }
  for (const o of safe) around(o.x, o.z, o.r + 9, (c, e) => { S[c] = Math.max(S[c], Math.min(first[c], o.r + 8 - e)); });
  for (let k = 0; k < N; k++) top[k] = S[k] > 0 ? 1 : 0;
  // mảng vụn, mảng không có lối nào chạm tới thì bỏ
  const gate = new Float32Array(N).fill(99), seen = new Uint8Array(N);
  for (const q of [...L.lanes, ...extra]) {      // khe vào bãi khuất: dốc đi thẳng góc với mép
    const k = at(q.x, q.z);
    let near0 = 0; if (q.a === undefined) { let m = 26; around(q.x, q.z, 26, (n, e) => { if (top[n] && e < m) { m = e; near0 = own(n); } }); if (!near0) continue; }
    else if (!own(k) && !group[q.a] && !group[q.b] || group[q.a] === group[q.b]) continue;
    const g = near0 || group[q.a] || group[q.b]; let c = -1, m = 1e9;
    around(q.x, q.z, 34, (n, e) => { if (top[n] && group[lab[n]] === g && S[n] > 3 && e < m) { m = e; c = n; } });
    if (c < 0) continue;
    const u = X(c) - q.x, v = Z(c) - q.z, l = Math.hypot(u, v) || 1;
    for (let t = -30; t <= l + 18; t += 2) around(q.x + (u / l) * t, q.z + (v / l) * t, 12, (n, e) => { if (e < gate[n]) gate[n] = e; });
  }
  // cụm nhà chưa có đường tới: mở dốc về phía con đường gần nhất
  const paved = near(way);
  for (const [a] of lived) if (group[a]) { let c = -1, m = 1e9, got = false; for (let k = 0; k < N; k++) if (lab[k] === a && top[k]) { if (S[k] < 7 && Math.min(lane[k], gate[k]) < 2) { got = true; break; } if (paved.d[k] < m) { m = paved.d[k]; c = k; } } if (!got && c >= 0 && m < 90) { const to = paved.src[c], u = X(to) - X(c), v = Z(to) - Z(c), l = Math.hypot(u, v) || 1; for (let t = -14; t <= l; t += 2) around(X(c) + (u / l) * t, Z(c) + (v / l) * t, 12, (n, e) => { if (e < gate[n]) gate[n] = e; }); } }
  const path = (k) => Math.min(lane[k], gate[k]);
  for (let k = 0; k < N; k++) {
    if (!top[k] || seen[k]) continue;
    const l = [k]; seen[k] = 1; let road = 0;
    for (let q = 0; q < l.length; q++) { if (path(l[q]) < 2 && S[l[q]] < 7) road++; for (const o of [1, -1, W, -W]) { const n = l[q] + o; if (top[n] && !seen[n] && own(n) === own(k)) { seen[n] = 1; l.push(n); } } }
    if (l.length < (lived.has(lab[k]) ? 40 : 90) || !road) for (const c of l) top[c] = 0; else { const q = list[own(k)]; q.area += l.length * STEP * STEP; q.x = X(l[l.length >> 1]); q.z = Z(l[l.length >> 1]); }
  }

  // ------------------------------------------------ ghi vào hình thế: vách ở mép, dốc thoải ở chỗ có lối (sát nhà thì chỉ riêng mặt đường được dốc)
  const walls = new Set(homes.map((o) => at(o.x, o.z))), house = near((k) => walls.has(k)).d, foot = near((k) => top[k]), rim = near((k) => !top[k]), deep = rim.d, tier = new Uint8Array(N), E = new Float32Array(N).fill(0.5), R = new Float32Array(N), U = new Float32Array(N), V = new Float32Array(N), old = Float32Array.from(out);
  // thềm trải rộng hay khép lại tuỳ chỗ trống hai bên mép
  const load = new Uint8Array(N); for (const o of spots) around(o.x, o.z, o.r + 2, (c) => { load[c] = 1; });
  const all = (k) => load[k] || (lane[k] < 3 && lane[top[k] ? rim.src[k] : foot.src[k]] > 9);
  const over = room((k) => rim.src[k], (k) => rim.d[k], (k) => top[k], (k) => (all(k) || !flat(k) ? rim.d[k] - 3 : 99));
  const under = room((k) => foot.src[k], (k) => foot.d[k], (k) => !top[k], (k) => (all(k) || ban(k) || Math.abs(out[k] - list[own(foot.src[k])].lev) > 0.03 ? foot.d[k] - 5 : 99));
  for (let k = 0; k < N; k++) {
    if (foot.d[k] > 26) { S[k] = -99; continue; }
    const src = foot.src[k], { n, lev: h0 } = list[own(src)];
    if (!top[k]) S[k] = own(k) === own(src) && S[k] > -8 && S[k] <= 0 ? clamp(S[k], -foot.d[k], 4 - foot.d[k]) : 0.1 - Math.max(foot.d[k] - 2, 0.1);
    else S[k] = clamp(S[k], deep[k] - 4, deep[k]);      // các nét sửa ở trên làm S nhảy bậc; đưa về đúng khoảng cách tới mép thì dốc mới đều
    tier[k] = n;
    // chân dốc rộng bằng chỗ dốc ở mép, kể cả khi con đường dừng ngay mép
    const w = soft(0.25, 0.6, (1 - soft(3, 9, Math.min(path(k), path(src)))) * Math.max(soft(6, 12, house[k]), 1 - soft(2, 6, Math.min(lane[k], lane[src])))), q = (5.6 + 3 * n) * w, a = top[k] ? under(src) : under(k), b = top[k] ? over(k) : over(rim.src[src] >= 0 ? src : k), lo = Math.max(a, q), hi = Math.max(b, q), drop = TIER * n - TALL;
    if (ban(k) && !top[k] || Math.abs(old[k] - h0) > 0.03) { S[k] = -99; continue; }
    const s = S[k] + lobe(k, Math.min(a, b)) * (1 - w);
    out[k] = h0 + climb(s, lo, hi); E[k] = grain(s, lo, hi, w); R[k] = top[k] ? hi : lo;
    if (s < -lo - 5) { S[k] = -99; continue; }      // ngoài chân vách không để phần bù lan sang khấc bên cạnh
    if (h0 & 1) U[k] = drop; else V[k] = drop;
  }
  // phần bù là của mặt bằng bên trên; ô chân vách nào kề ngay một khấc đi xuống thì bỏ phần bù, không thì khấc dưới bị khoét sâu thêm mấy tầng
  for (let k = W + 1; k < N - W - 1; k++) if (U[k] || V[k]) { const h0 = Math.floor(out[k] + 0.03); if (out[k] < h0 + 0.03 && [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1].some((o) => out[k + o] < h0 - 0.01)) U[k] = V[k] = 0; }
  return { list: list.slice(1).filter((q) => q.area), S, tier, E, R, U, V };
}
