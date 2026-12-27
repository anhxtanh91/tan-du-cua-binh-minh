// Hỏi luồng nền (planWorker.js) lấy mặt bằng thành phố. Trình duyệt không cho mở luồng, hay luồng hỏng, thì tính ngay ở luồng chính.
const wait = new Map();
let worker = null;

/** Mặt bằng của thành phố id, tính trước ở luồng nền; make: cách tính tại chỗ khi luồng nền không dùng được. */
export function planOf(id, make) {
  return new Promise((ok) => {
    const here = () => { wait.delete(id); ok(make()); };
    try {
      worker ??= open();
      wait.set(id, { ok, here });
      worker.postMessage(id);
    } catch { here(); }
  });
}
function open() {
  const w = new Worker(new URL('./planWorker.js', import.meta.url), { type: 'module' });
  w.onmessage = ({ data: { id, plan, error } }) => { const q = wait.get(id); wait.delete(id); if (error) q?.here(); else q?.ok(plan); if (!wait.size) close(); };
  w.onerror = (e) => { e.preventDefault(); const l = [...wait.values()]; close(); for (const q of l) q.here(); };
  return w;
}
function close() { worker?.terminate(); worker = null; }
