// Tim đường đua: dùng chung cho cuộc đua (race.js) và lúc dựng sân (map/raceGround.js).
export const STEP = 1.5;
/** Đường đua track thành dãy điểm cách đều {x, z, tx, tz: hướng chạy, k: độ cong}. */
export function courseOf(track) {
  const l = track.l, n = l.length, fine = [];
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => l[(i + k + n) % n]), m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5)), e = 0.4; for (let j = 0; j < m; j++) { const t = j / m, h = (k) => { const p = (c[k] - a[k]) * e, q = (d[k] - b[k]) * e; return (2 * t ** 3 - 3 * t * t + 1) * b[k] + (t ** 3 - 2 * t * t + t) * p + (3 * t * t - 2 * t ** 3) * c[k] + (t ** 3 - t * t) * q; }; fine.push([h(0), h(1)]); } }
  let L = 0; const run = fine.map((p, i) => { const q = fine[(i + 1) % fine.length], o = L; L += Math.hypot(q[0] - p[0], q[1] - p[1]); return o; });
  const N = Math.round(L / STEP), pts = [];
  for (let i = 0, j = 0; i < N; i++) { const w = (i / N) * L; while (j + 1 < run.length && run[j + 1] <= w) j++; const p = fine[j], q = fine[(j + 1) % fine.length], e = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = (w - run[j]) / e; pts.push({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t }); }
  pts.forEach((p, i) => { const a = pts[(i - 2 + N) % N], b = pts[(i + 2) % N], e = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / e; p.tz = (b.z - a.z) / e; });
  pts.forEach((p, i) => { const a = pts[(i - 2 + N) % N], b = pts[(i + 2) % N]; p.k = (a.tx * b.tz - a.tz * b.tx) / (4 * STEP); });
  return { track, pts, L, N, half: track.half, logs: (track.logs ?? []).map((f) => f * L), at(d, lane = 0) { const u = (((d / L) * N) % N + N) % N, i = Math.floor(u), t = u - i, p = pts[i], q = pts[(i + 1) % N]; return { x: p.x + (q.x - p.x) * t - p.tz * lane, z: p.z + (q.z - p.z) * t + p.tx * lane, tx: p.tx, tz: p.tz, k: p.k }; } };
}
