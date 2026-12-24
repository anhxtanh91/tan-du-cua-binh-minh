// Nhà của Khu Ổ Chuột: lều ván xiêu vẹo, mái thủng trơ rui, vải rách che cửa, nhà chồng tầng nghiêng ngả, nhà đã sập.
// Mặt trước quay về +z, gốc ở giữa chân nhà. city/plan.js đặt chúng xô lệch, mỗi căn một góc.
const HALF = Math.PI / 2;
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const RAGS = ['rách nâu', 'rách đỏ', 'rách xanh'];

/** Mái một dốc ghép từng tấm ván dài ngắn không đều, thiếu vài tấm lộ rui và lòng nhà tối. y: cao độ giữa mái; a: độ dốc ra phố. */
function brokenRoof(k, { w, L, y, z = 0, a, seed, mats = ['greyplank', 'driftwood'], miss = 0.16, rag = true }) {
  const n = Math.round(w / 0.34), s = w / n, on = (x, t, up, W, l, mat, o = {}) => k.box(mat, x, y - t * Math.sin(a) + up, z + t * Math.cos(a), W, 0.05, l, { rx: a, ...o });
  on(0, 0, -0.14, w * 0.9, L * 0.86, 'dark');
  for (let i = 0; i < 4; i++) on((i / 3 - 0.5) * w * 0.88, 0, -0.08, 0.1, L * 0.96, 'driftwood', { t: 0.7 });
  for (const t of [-0.3, 0.32]) on(0, t * L, -0.05, w * 0.96, 0.09, 'driftwood', { t: 0.75 });
  for (let i = 0; i < n; i++) {
    const q = rnd(seed * 3 + i), x = (i + 0.5) * s - w / 2;
    if (q < miss * 0.5) continue;
    const l = q < miss * 1.6 ? L * (0.34 + rnd(seed + i * 5) * 0.25) : L + (rnd(seed + i * 7) - 0.5) * 0.5;
    on(x, q < miss * 1.6 ? (rnd(seed + i) < 0.5 ? -1 : 1) * (L - l) / 2 : (rnd(seed + i * 9) - 0.5) * 0.18, (i % 2) * 0.035, s * 1.04, l, mats[Math.floor(rnd(seed + i * 11) * mats.length)], { t: 0.5 + rnd(seed + i * 13) * 0.42, ry: (rnd(seed + i * 17) - 0.5) * 0.08 });
  }
  if (rag) { on((rnd(seed + 2) - 0.5) * w * 0.4, L * 0.14, 0.09, w * 0.42, L * 0.5, 'patch', { t: 0.85, ry: 0.12 }); on((rnd(seed + 3) - 0.5) * w * 0.7, -L * 0.2, 0.1, w * 0.3, L * 0.34, 'mudwall', { t: 0.7, ry: -0.2 }); }
  for (let i = 0; i < 4; i++) { const t = (rnd(seed + i + 4) - 0.5) * L * 0.7; k.lump('rock', (rnd(seed + i) - 0.5) * w * 0.85, y - t * Math.sin(a) + 0.16, z + t * Math.cos(a), 0.15, 0.1, 0.13, { rough: 0.5, seed: i }); }
}
/** Ván đóng chằng vá tường, mảng tường vỡ trơ ruột tối. */
function patches(k, w, h, z, seed, holes = 1, busy = []) {
  for (let i = 0; i < 5; i++) { const x = (rnd(seed + i * 3) - 0.5) * w * 0.86; if (busy.some((q) => Math.abs(q - x) < 0.55)) continue; k.box(i % 2 ? 'greyplank' : 'driftwood', x, 0.1 + rnd(seed + i) * (h - 1.1), z + 0.03, 0.2 + rnd(seed + i * 5) * 0.12, 0.7 + rnd(seed + i * 7) * 0.5, 0.05, { rz: (rnd(seed + i * 9) - 0.5) * 0.7, grain: 1, t: 0.75 + rnd(seed + i) * 0.5 }); }
  for (let i = 0; i < holes; i++) {
    const x = (rnd(seed + i * 19 + 1) < 0.5 ? -1 : 1) * w * 0.36, y = i ? 0.25 : h - 0.62;
    k.slab('dark', [[-0.34, 0], [-0.1, -0.12], [0.3, 0.03], [0.36, 0.3], [0.08, 0.46], [-0.2, 0.36]], z + 0.005, 0.02, { x, y });
    for (const q of [-0.14, 0.14]) k.box('driftwood', x + q, y - 0.1, z + 0.03, 0.05, 0.6, 0.03, { rz: q * 0.6, t: 0.8 });
  }
}
/** Tấm vải rách căng trên hai cọc xiêu làm mái hiên. */
function tarp(k, x, y, z, w, d, rag) {
  k.card(rag, x, y - 0.35, z + d * 0.46, w, d * 1.05, { rx: -HALF + 0.42 });
  for (const s of [-1, 1]) k.bar('driftwood', [x + s * w * 0.46, 0, z + d + (s > 0 ? 0.1 : -0.12)], [x + s * w * 0.44, y - 0.2 + s * 0.08, z + d * 0.88], 0.045);
}

function shack(o) {
  return (k) => {
    const { w, d, h, wall, lean = 0.05, seed, door = 0.5, awn = false, miss = 0.18, mats } = o, f = d / 2, a = 0.3, x = door * (w / 2 - 0.6), top = 1.6, wx = -door * (w / 2 - 0.65);
    k.turn(lean, () => {
      k.box(wall, 0, -0.15, 0, w, h + 0.15, d, { t: 0.8 });
      for (const s of [-1, 1]) for (const q of [-1, 1]) k.box('driftwood', s * (w / 2), -0.2, q * f, 0.16, h + 0.3 + rnd(seed + s + q * 2) * 0.5, 0.16, { grain: 1, t: 0.8 });
      for (const s of [-1, 1]) k.at(s * (w / 2 - 0.04), h, 0, HALF, () => k.slab(wall, [[-f, 0], [f, 0], [s > 0 ? f : -f, Math.tan(a) * d]], -0.04, 0.08));
      k.box(wall, 0, h, -f + 0.04, w, Math.tan(a) * d, 0.08);
      brokenRoof(k, { w: w + 0.55, L: d / Math.cos(a) + 0.7, y: h + Math.tan(a) * f, a, seed, miss, mats });
      k.box('dark', x, 0, f + 0.01, 0.8, top, 0.03); k.doorAt = x;
      if (seed % 2) k.card(RAGS[seed % 3], x + 0.05, 0.12, f + 0.05, 0.86, top - 0.1); else k.at(x - 0.38, 0, f + 0.04, -0.45, () => k.box('greyplank', 0.36, 0.05, 0, 0.72, top - 0.1, 0.06, { t: 0.8, rz: -0.06 }));
      k.box('driftwood', x, top, f + 0.05, 1.1, 0.12, 0.1, { grain: 1, rz: 0.05 });
      k.card(seed % 3 ? 'warm' : 'dark', wx, top - 0.6, f + 0.02, 0.52, 0.6); for (const q of [-0.3, 0.3]) k.box('driftwood', wx + q, top - 0.68, f + 0.05, 0.08, 0.76, 0.08, { grain: 1, rz: q * 0.2 }); k.box('driftwood', wx, top - 0.3, f + 0.06, 0.72, 0.09, 0.05, { rz: 0.3, grain: 1 });
      patches(k, w, h, f, seed, 2, [x, wx]);
    });
    // cọc chống cho khỏi đổ
    k.bar('driftwood', [Math.sign(-lean || 1) * (w / 2 + 0.55), 0, f * 0.5], [Math.sign(-lean || 1) * (w / 2 + 0.02), h * 0.85, f * 0.3], 0.06);
    if (awn) tarp(k, wx * 0.5, h - 0.05, f, w * 0.62, 1.1, RAGS[(seed + 1) % 3]);
  };
}
/** Nhà trọ hai ba tầng chồng nhau, mỗi tầng ngả một phía. */
function tenement(o) {
  return (k) => {
    const { w, d, n, seed, tilt = 0.05 } = o, f = d / 2, H = 2.05;
    let y = 0, off = 0;
    for (let i = 0; i < n; i++) {
      const lean = (rnd(seed + i * 3) < 0.5 ? -1 : 1) * tilt * (0.5 + rnd(seed + i) * 0.7), W = w + (i ? 0.25 : 0) - (i === 2 ? 0.7 : 0), mat = ['mudwall', 'greyplank', 'driftwood'][(i + seed) % 3], F = f + i * 0.14;
      k.at(off, y, 0, (rnd(seed + i * 2) - 0.5) * 0.12, () => k.turn(lean, () => {
        k.box(mat, 0, -0.1, i * 0.07, W, H + 0.12, d + i * 0.14, { t: 0.85 });
        for (const q of [0, H - 0.12]) k.box('driftwood', 0, q, F + 0.03, W + 0.25, 0.14, 0.12, { grain: 1, t: 0.8 });
        for (const x of [-W / 2, W / 2]) k.box('driftwood', x, -0.1, F, 0.15, H + 0.2, 0.15, { grain: 1, t: 0.75 });
        const m = Math.max(2, Math.round(W / 1.5)), xs = Array.from({ length: m }, (_, q) => (q - (m - 1) / 2) * (W / m)), z = F + 0.02;
        xs.forEach((x, q) => {
          if (!i && !q) { k.doorAt = x; k.box('dark', x, 0, z, 0.8, 1.58, 0.03); k.card(RAGS[seed % 3], x, 0.14, z + 0.05, 0.84, 1.45); k.box('driftwood', x, 1.58, z + 0.03, 1, 0.12, 0.1, { grain: 1, rz: -0.05 }); return; }
          const lit = rnd(seed + q + i * 4) < 0.6;
          k.card(lit ? 'warm' : 'dark', x, 0.88, z, 0.55, 0.7); k.box('driftwood', x, 0.8, z + 0.05, 0.75, 0.08, 0.14, { rz: 0.05 }); k.box('driftwood', x, 1.56, z + 0.03, 0.75, 0.09, 0.09);
          if (!lit) for (const s of [-1, 1]) k.box('greyplank', x, 1.16, z + 0.05, 0.86, 0.15, 0.04, { rz: s * 0.45, grain: 1 });
          else if (rnd(seed + q) < 0.6) k.box('greyplank', x - 0.42, 0.72, z + 0.05, 0.32, 0.74, 0.05, { rz: 0.28 });
        });
        patches(k, W, H, z, seed * 5 + i, 1, xs);
      }));
      // sàn đỡ tầng trên thò ra
      if (i < n - 1) for (let q = 0; q < 5; q++) k.box('driftwood', off + (q / 4 - 0.5) * w, y + H - 0.04, f + 0.2 + i * 0.14, 0.12, 0.14, 0.5, { grain: 1, t: 0.8 });
      off -= Math.sin(lean) * H * 0.6; y += H;
    }
    const a = 0.3, top = w - (n > 2 ? 0.7 : 0), rise = Math.tan(a) * d;
    for (const s of [-1, 1]) k.at(off + s * (top / 2), y, 0, HALF, () => k.slab('greyplank', [[-f, 0], [f, 0], [s > 0 ? f : -f, rise]], -0.04, 0.08, { t: 0.8 }));
    k.box('greyplank', off, y, -f, top, rise, 0.08);
    k.turn((rnd(seed) - 0.5) * 0.05, () => brokenRoof(k, { w: top + 0.7, L: d / Math.cos(a) + 0.8, y: y + rise / 2 + 0.05, z: 0.1, a, seed, miss: 0.2 }));
    if (n > 1) { const x = w / 2 + 0.5; for (let i = 0; i < 9; i++) if (i !== 5) k.box('driftwood', x, 0.2 + i * 0.23, f - 0.15 - i * 0.3, 0.8, 0.07, 0.28, { t: 0.95, rz: (rnd(seed + i) - 0.5) * 0.16 }); for (const s of [-1, 1]) k.bar('driftwood', [x + s * 0.4, 0.1, f + 0.05], [x + s * 0.4, 2.2, -f + 0.5], 0.05); }
    k.bar('#6d5a3c', [-w / 2, 3.35, f + 0.5], [w / 2, 3.2, f + 0.5], 0.015, { n: 4 }); k.card(seed % 2 ? 'laundry' : 'rách xanh', -0.1, 2.5, f + 0.51, w * 0.7, 0.8);
    if (o.awn) tarp(k, w * 0.2, 1.95, f, w * 0.5, 1, RAGS[(seed + 2) % 3]);
  };
}
/** Nhà vách đất lở, mái tranh thủng. */
function mudHut(seed, lean) {
  return (k) => {
    const w = 3.2, d = 3, f = d / 2, h = 1.9;
    k.turn(lean, () => {
      k.box('mudwall', 0, -0.15, 0, w, h + 0.15, d); for (const x of [-w / 2, w / 2]) k.box('driftwood', x, -0.1, f, 0.14, h + 0.1, 0.14, { grain: 1 });
      k.gable('thatch', 0, h, 0, d, w, 1.35, { over: 0.45, ends: 0.35, trim: 'driftwood' });
      for (const s of [-1, 1]) k.at(s * (w / 2 - 0.05), h, 0, HALF, () => k.slab('mudwall', [[-f, 0], [f, 0], [0, 1.28]], -0.05, 0.1));
      // lỗ thủng trên mái, rơm tuột
      const a = Math.atan2(1.35, f), on = (x, t, up, W, l, mat, o = {}) => k.box(mat, x, h + 1.35 * (1 - t) + 0.1 + up, f * t, W, 0.05, l, { rx: a, ...o });
      on(-0.6, 0.42, 0.06, 0.85, 0.75, 'dark'); on(-0.35, 0.62, 0.065, 0.6, 0.5, 'dark'); for (const x of [-0.85, -0.5, -0.15]) on(x, 0.48, 0.1, 0.06, 1, 'driftwood', { ry: x * 0.1 });
      on(0.75, 0.6, 0.09, 0.9, 0.8, 'patch', { ry: 0.15 });
      for (let i = 0; i < 9; i++) k.box('thatch', (i / 8 - 0.5) * w * 1.1, h - 0.36 - rnd(seed + i) * 0.22, f + 0.42, 0.2, 0.34, 0.05, { rz: (rnd(seed + i * 3) - 0.5) * 0.6, t: 0.8 });
      k.doorAt = 0.7; k.box('dark', 0.7, 0, f + 0.01, 0.8, 1.55, 0.03); k.box('driftwood', 0.7, 1.55, f + 0.04, 1.05, 0.12, 0.12, { grain: 1, rz: 0.06 }); k.card(RAGS[seed % 3], 0.7, 0.1, f + 0.05, 0.84, 1.42);
      k.card('warm', -0.75, 0.95, f + 0.02, 0.5, 0.6); k.box('driftwood', -0.75, 1.55, f + 0.04, 0.7, 0.1, 0.1, { rz: -0.08 }); k.box('driftwood', -0.75, 0.87, f + 0.05, 0.7, 0.08, 0.12);
      patches(k, w, 1.3, f, seed, 2, [0.7, -0.75]);
    });
  };
}
/** Lều vải rách dựng trên khung cọc. */
function ragTent(seed) {
  return (k) => {
    const w = 2.7, d = 2.8, h = 1.95, f = d / 2, L = Math.hypot(w / 2 + 0.1, h), a = Math.atan2(h, w / 2 + 0.1);
    for (const q of [-1, 1]) { for (const s of [-1, 1]) k.bar('driftwood', [s * (w / 2 + 0.05), 0, q * f], [-s * 0.2, h + 0.28, q * f], 0.05); } k.bar('driftwood', [0, h, -f - 0.25], [0.05, h - 0.08, f + 0.3], 0.05);
    for (const s of [-1, 1]) k.at(s * (w / 4 + 0.02), h / 2, 0, 0, () => k.turn(-s * a, () => { k.box('dark', 0, -0.05, 0, L * 0.92, 0.02, d * 0.93); k.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => k.card(RAGS[(seed + (s > 0 ? 1 : 0)) % 3], 0, 0.02 - L / 2, 0, d + 0.2, L, { rx: -HALF, ry: HALF })); }));
    k.slab('patch', [[-w / 2, 0], [w / 2, 0], [0, h - 0.05]], -f + 0.05, 0.03, { t: 0.7 }); k.slab('dark', [[-w / 2 + 0.2, 0], [w / 2 - 0.2, 0], [0, h - 0.2]], f - 0.12, 0.02);
    k.card(RAGS[seed % 3], -0.62, 0, f, 0.95, 1.05, { ry: 0.35 }); k.doorAt = 0.25;
    k.box('greyplank', 0.2, 0, f + 0.35, 1.3, 0.06, 0.6, { ry: 0.2, t: 0.8 }); k.crate(w / 2 + 0.1, 0, f - 0.3, 0.45, 0.3); k.lump('rock', -w / 2, 0.1, f - 0.2, 0.2, 0.15, 0.2, { rough: 0.5 });
  };
}
/** Hai túp lều dựa vào nhau, cao thấp lệch góc. */
const twin = (A, B) => (k) => { k.at(-1.45, 0, 0.1, 0.16, () => shack(A)(k)); const at = -1.45 + k.doorAt; k.at(1.5, 0, -0.15, -0.2, () => shack(B)(k)); k.doorAt = at; };
/** Nhà đã sập: vách gãy, mái tuột xuống nền, xà gồ ngổn ngang. Không ai ở. */
function ruin(seed, mat) {
  return (k) => {
    const w = 3.8, d = 3, f = d / 2, jag = (l, hi, s) => { const p = [[-l / 2, 0], [l / 2, 0]]; for (let i = 5; i >= 0; i--) p.push([(i / 5 - 0.5) * l, hi * (0.35 + 0.65 * rnd(s + i * 3))]); return p; };
    k.slab(mat, jag(w, 2.5, seed), -f, 0.16, { t: 0.8 }); k.at(-w / 2, 0, 0, HALF, () => k.slab(mat, jag(d, 2.1, seed + 9), 0, 0.14, { t: 0.75 })); k.slab(mat, jag(1.3, 1.7, seed + 5), f - 0.1, 0.14, { x: -w / 2 + 0.65, t: 0.85 }); k.at(w / 2, 0, 0, HALF, () => k.slab(mat, jag(d * 0.6, 1, seed + 13), -0.1, 0.14, { t: 0.75 }));
    k.box('dark', 0, 0, 0, w - 0.3, 0.04, d - 0.3);
    for (const [x, z, h] of [[-w / 2, -f, 2.7], [w / 2, -f, 2.2], [-w / 2, f, 1.9], [0.2, -f, 2.5]]) k.bar('driftwood', [x, 0, z], [x + (rnd(seed + x) - 0.5) * 0.5, h, z + 0.1], 0.09);
    k.turn(-0.24, () => k.at(0.5, 0, 0, 0.15, () => brokenRoof(k, { w: 2.7, L: 2.6, y: 1.05, z: 0, a: 0.62, seed, miss: 0.4 })));
    k.bar('driftwood', [-1.6, 1.9, -f + 0.2], [1.2, 0.15, f + 0.35], 0.09); k.bar('driftwood', [1.8, 1.7, -f + 0.1], [0.2, 0.1, f + 0.2], 0.08); k.bar('driftwood', [-1.3, 0.12, f + 0.4], [0.9, 0.3, f - 0.1], 0.08);
    for (let i = 0; i < 12; i++) k.lump(i % 3 ? 'mudwall' : 'rock', (rnd(seed + i) - 0.5) * w * 1.05, 0.08, f * (0.2 + rnd(seed + i * 5) * 1.05), 0.12 + rnd(seed + i * 7) * 0.2, 0.1 + rnd(seed + i * 2) * 0.14, 0.14, { rough: 0.6, seed: i, t: 0.85 });
    for (let i = 0; i < 6; i++) k.box('greyplank', (rnd(seed + i * 11) - 0.5) * w * 0.9, 0.05 + i * 0.03, f * (0.4 + rnd(seed + i * 4) * 0.8), 1.1, 0.06, 0.2, { ry: rnd(seed + i * 6) * 3, rz: (rnd(seed + i) - 0.5) * 0.3, t: 0.8 });
    k.card(RAGS[seed % 3], -0.9, 0.9, f + 0.06, 0.9, 1);
  };
}
/** Đống đổ nát thấp lấp các góc trống. */
const debris = (k) => { for (let i = 0; i < 9; i++) k.lump(i % 2 ? 'mudwall' : 'rock', (rnd(i) - 0.5) * 1.5, 0.09, (rnd(i * 3) - 0.5) * 0.9, 0.13 + rnd(i * 5) * 0.16, 0.12 + rnd(i * 7) * 0.12, 0.15, { rough: 0.6, seed: i }); for (let i = 0; i < 5; i++) k.box(i % 2 ? 'greyplank' : 'driftwood', (rnd(i * 9) - 0.5) * 0.9, 0.1 + i * 0.05, (rnd(i * 4) - 0.5) * 0.7, 1.2, 0.06, 0.18, { ry: rnd(i * 6) * 3, rz: (rnd(i * 2) - 0.5) * 0.4, t: 0.85 }); k.card('rách nâu', 0.3, 0.15, 0.3, 0.8, 0.7, { rx: -1.1 }); };
/** Hàng rào ván gãy, tấm còn tấm mất. */
const wreckFence = (k) => { for (const x of [-1.5, 0, 1.5]) k.box('driftwood', x, 0, 0, 0.13, 1.15, 0.13, { grain: 1, rz: x * 0.05 }); k.box('driftwood', -0.1, 0.72, 0, 3, 0.1, 0.07, { grain: 1, rz: 0.06 }); for (let i = 0; i < 10; i++) if (rnd(i * 3 + 1) > 0.24) k.box('greyplank', -1.4 + i * 0.31, 0, 0.05, 0.27, 0.65 + rnd(i) * 0.65, 0.05, { grain: 1, rz: (rnd(i * 7) - 0.5) * 0.35, t: 0.75 + rnd(i * 5) * 0.4 }); };

/** [rộng, sâu, hàm dựng, 'hoang' khi không ai ở]. */
export const SLUM = {
  'lều ván 1': [3.2, 2.9, shack({ w: 3, d: 2.7, h: 1.95, wall: 'greyplank', seed: 1, lean: 0.055, awn: true })],
  'lều ván 2': [2.8, 2.9, shack({ w: 2.6, d: 2.7, h: 2.1, wall: 'driftwood', seed: 5, lean: -0.08, door: -0.5, miss: 0.28 })],
  'lều ván 3': [3.7, 2.9, shack({ w: 3.5, d: 2.7, h: 1.9, wall: 'mudwall', seed: 9, lean: 0.04, door: -0.6, mats: ['greyplank', 'patch', 'driftwood'] })],
  'lều ván 4': [2.6, 2.7, shack({ w: 2.4, d: 2.5, h: 2.25, wall: 'greyplank', seed: 14, lean: 0.09, miss: 0.32, awn: true })],
  'nhà vách đất': [3.4, 3.1, mudHut(3, 0.03)], 'nhà vách đất 2': [3.4, 3.1, mudHut(7, -0.055)],
  'lều rách 1': [3, 2.9, ragTent(1)], 'lều rách 2': [3, 2.9, ragTent(2)],
  'lều ghép': [5.8, 3, twin({ w: 2.8, d: 2.6, h: 2.15, wall: 'mudwall', seed: 21, lean: 0.05, door: -0.5 }, { w: 2.6, d: 2.4, h: 1.75, wall: 'greyplank', seed: 24, lean: -0.07, miss: 0.25, awn: true })],
  'nhà chồng 1': [4.6, 3.3, tenement({ w: 3.7, d: 3, n: 2, seed: 2, awn: true })],
  'nhà chồng 2': [5.4, 3.3, tenement({ w: 4.4, d: 3, n: 3, seed: 6 })],
  'nhà chồng 3': [4, 3.1, tenement({ w: 3.1, d: 2.8, n: 3, seed: 11, tilt: 0.07 })],
  'nhà sập 1': [4, 3.2, ruin(3, 'mudwall'), 'hoang'], 'nhà sập 2': [4, 3.2, ruin(8, 'greyplank'), 'hoang'],
};
/** Số mẫu tấm rào quây khu ổ chuột. */
export const SHANTY = 7;
/** Một tấm rào dài 2,6 m chắp từ ván thừa, cửa cũ, vải rách, cành cây: cao thấp lô nhô, ngả nghiêng. Mỗi v là một kiểu. */
const shanty = (v) => (k) => {
  const L = 2.6, H = 1.75, sd = v * 31 + 5, lean = (x) => Math.sin(x * 1.3 + v) * 0.1;
  for (const x of [-L / 2, 0.1 * (v % 3) - 0.1]) k.bar('driftwood', [x, -0.1, -0.06], [x + (rnd(sd + x) - 0.5) * 0.3, H + 0.15 + rnd(sd + x * 7) * 0.45, -0.06 + (rnd(sd + x * 3) - 0.5) * 0.3], 0.075, { n: 5, t: 0.75 });
  for (const y of [0.45, 1.2]) k.box('driftwood', 0, y + (rnd(sd + y) - 0.5) * 0.15, -0.03, L + 0.25, 0.1, 0.07, { grain: 1, rz: (rnd(sd + y * 5) - 0.5) * 0.12, t: 0.7 });
  // tấm vá lớn choán một khoảng, phần còn lại đóng ván dọc
  const big = [null, [-0.55, 1], [0.6, 0.95], null, [0.35, 1.2], [-0.5, 1.15], null][v];
  for (let x = -L / 2 + 0.1, i = 0; x < L / 2 - 0.04; i++) {
    const w = 0.17 + rnd(sd + i * 3) * 0.15, c = x + w / 2; x += w + (rnd(sd + i * 11) < 0.2 ? 0.1 : 0.015);
    if (big && Math.abs(c - big[0]) < big[1] / 2 - 0.05) continue;
    const q = rnd(sd + i * 5), h = q < 0.14 ? 0.7 + q * 2 : H - 0.45 + rnd(sd + i * 7) * 0.85;
    k.box(['greyplank', 'driftwood', 'greyplank', 'mudwall'][Math.floor(rnd(sd + i * 13) * (v === 3 ? 4 : 3))], c, -0.05, 0.035 + (i % 2) * 0.03, w, h, 0.045, { grain: 1, rz: (rnd(sd + i * 17) - 0.5) * 0.17, rx: lean(c), t: 0.62 + rnd(sd + i * 19) * 0.5 });
  }
  if (v === 1) { k.box('greyplank', big[0], 0, 0.06, 0.92, 1.72, 0.07, { grain: 1, rz: 0.07, t: 0.95 }); for (const y of [0.3, 1.3]) k.box('driftwood', big[0], y, 0.12, 0.86, 0.12, 0.04, { grain: 1, rz: 0.07, t: 0.8 }); k.box('driftwood', big[0], 0.8, 0.12, 1.25, 0.1, 0.04, { grain: 1, rz: 0.75, t: 0.75 }); }      // cánh cửa cũ
  if (v === 2 || v === 5) { const x = big[0]; k.card(RAGS[v % 3], x, 0.12, 0.07, big[1] + 0.12, 1.5, { rz: 0.04 }); k.bar('driftwood', [x - big[1] / 2 - 0.15, 1.66, 0.04], [x + big[1] / 2 + 0.15, 1.58, 0.04], 0.045, { n: 5 }); k.box('driftwood', x, 0.05, 0.05, big[1] + 0.2, 0.1, 0.06, { grain: 1, rz: -0.04 }); }      // vải rách căng
  if (v === 4) { for (let i = 0; i < 6; i++) k.box(i % 2 ? 'greyplank' : 'driftwood', big[0] + (rnd(sd + i * 23) - 0.5) * 0.16, 0.03 + i * 0.25, 0.05 + (i % 2) * 0.025, big[1] + 0.2, 0.23, 0.05, { grain: 1, rz: (rnd(sd + i * 29) - 0.5) * 0.16, t: 0.65 + rnd(sd + i) * 0.4 }); }      // ván ngang
  if (v === 6) for (let i = 0; i < 9; i++) k.bar('driftwood', [-1.2 + i * 0.3, 0, 0.1], [-1.2 + i * 0.3 + (rnd(sd + i * 3) - 0.5) * 0.5, 1.5 + rnd(sd + i) * 0.8, 0.12], 0.03, { n: 4, t: 0.95 });      // cành cây cắm thêm
  if (v % 2 === 0) k.box('patch', -0.75 + v * 0.12, 0.55, 0.11, 0.5, 0.55, 0.03, { rz: 0.2, t: 0.8 });
  // cọc chống xiên và đá chèn chân
  if (v !== 3) k.bar('driftwood', [0.7 - v * 0.2, 0, -0.75], [0.6 - v * 0.2, 1.3, -0.05], 0.05, { n: 5, t: 0.75 });
  for (let i = 0; i < 3; i++) k.lump('rock', (rnd(sd + i * 37) - 0.5) * L, 0.05, (i % 2 ? -1 : 1) * 0.2, 0.17, 0.12, 0.14, { rough: 0.6, seed: i + v, t: 0.85 });
};
/** Lối vào: hai cọc gỗ xiêu, xà ngang vắt vải rách, cánh cổng xệ một bên, đèn lồng treo cọc. */
const crookedGate = (k) => {
  const w = 1.9;
  k.bar('driftwood', [-w, -0.1, 0], [-w + 0.2, 3.05, 0.1], 0.14, { n: 7, t: 0.8 }); k.bar('driftwood', [w, -0.1, 0], [w - 0.05, 2.75, -0.1], 0.13, { n: 7, t: 0.72 });
  k.bar('driftwood', [-w - 0.45, 2.85, 0.1], [w + 0.5, 2.5, -0.06], 0.1, { n: 6, t: 0.85 }); k.bar('driftwood', [-w + 0.1, 1.9, 0.05], [-w + 0.95, 2.72, 0.05], 0.055, { n: 5, t: 0.75 });
  for (const [x, l, i] of [[-1.05, 0.62, 0], [-0.3, 0.45, 2], [0.5, 0.7, 1], [1.2, 0.4, 0]]) k.card(RAGS[i], x, 2.84 - (x + w) * 0.09 - l, 0.12, 0.62, l, { rz: 0.06 });
  k.at(-w + 0.1, 0, 0.1, -1.15, () => { for (let i = 0; i < 5; i++) k.box(i % 2 ? 'driftwood' : 'greyplank', 0.2 + i * 0.27, 0.02 + i * -0.01, 0, 0.25, 1.35 + rnd(i * 7) * 0.45, 0.05, { grain: 1, rz: -0.06 + (rnd(i * 3) - 0.5) * 0.08, t: 0.7 + rnd(i * 5) * 0.4 }); for (const y of [0.35, 1.1]) k.box('driftwood', 0.72, y, 0.05, 1.4, 0.1, 0.05, { grain: 1, rz: -0.06, t: 0.7 }); });
  k.bar('#4a4038', [w - 0.2, 2.52, 0.05], [w - 0.2, 2.28, 0.05], 0.015, { n: 4 }); k.box('#4a4038', w - 0.2, 2.24, 0.05, 0.26, 0.05, 0.26); k.box('lamp', w - 0.2, 1.96, 0.05, 0.18, 0.28, 0.18); k.box('#4a4038', w - 0.2, 1.92, 0.05, 0.24, 0.05, 0.24);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.lump('rock', s * w + (rnd(i + s) - 0.5) * 0.5, 0.08, (rnd(i * 5 + s) - 0.5) * 0.6, 0.2, 0.15, 0.17, { rough: 0.6, seed: i, t: 0.85 });
};
/** Chỗ rào đổ rạp: cọc gãy hai bên, ván nằm bẹp dưới đất, bước qua được. */
const fallenFence = (k) => {
  for (const [x, h, q] of [[-1.6, 1.2, -0.3], [1.6, 0.8, 0.35]]) k.bar('driftwood', [x, -0.1, 0], [x + q, h, 0.1], 0.08, { n: 5, t: 0.75 });
  for (let i = 0; i < 9; i++) k.box(i % 2 ? 'greyplank' : 'driftwood', -1.15 + i * 0.29, 0.02 + (i % 3) * 0.02, 0.55 + (rnd(i * 3) - 0.5) * 0.5, 0.22, 0.04, 1.1 + rnd(i * 7) * 0.5, { ry: (rnd(i * 5) - 0.5) * 0.5, t: 0.7 + rnd(i * 11) * 0.4 });
  k.box('driftwood', 0, 0.09, 0.7, 2.5, 0.05, 0.1, { ry: 0.12, t: 0.7 }); k.card('rách nâu', 0.5, 0.13, 0.7, 0.9, 0.8, { rx: -HALF });
};

export const SLUM_BITS = {
  ...Object.fromEntries(Array.from({ length: SHANTY }, (_, v) => [`rào lụp xụp ${v}`, shanty(v)])), 'cổng xiêu': crookedGate, 'rào đổ': fallenFence,
  'đống đổ nát': debris, 'rào gãy': wreckFence };
