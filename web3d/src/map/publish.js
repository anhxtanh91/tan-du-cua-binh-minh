// Đẩy bản nháp của F2 lên web chung: ghi thẳng public/map/ch1.json.gz vào nhánh main trên GitHub, rồi GitHub tự dựng lại trang (vài phút).
// Khoá GitHub do người làm game tự tạo và dán vào, chỉ nằm trong localStorage của trình duyệt này, chỉ gửi tới api.github.com; không bao giờ ghi vào bản đồ hay vào kho mã.
import { file } from './draft.js';

const REPO = 'anhxtanh91/tan-du-cua-binh-minh', API = `https://api.github.com/repos/${REPO}`, DIR = 'web3d/public/map', NAME = 'ch1.json.gz', OLD = 'ch1.json';
const KEY = 'tdbm_khoa_github', LAST = 'tdbm_da_day';      // LAST: mã của file bản đồ trên main sau lần đẩy gần nhất
/** Trang tạo khoá, điền sẵn tên và quyền; người dùng chỉ còn chọn kho. */
export const MAKE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'Ban do game F2', description: 'De che do F2 day ban do len web', target_name: REPO.split('/')[0], expires_in: '366', contents: 'write' })}`;

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); };
export const hasKey = () => !!get(KEY);
export const dropKey = () => put(KEY, null);

/** Lỗi có lời giải thích cho người dùng. kind: 'khoá', 'khác bản', 'mạng'. */
const fail = (kind, text) => Object.assign(new Error(text), { kind });
async function call(path, { key = get(KEY), method = 'GET', body } = {}) {
  let r;
  try { r = await fetch(path ? `${API}/${path}` : API, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${key}`, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); } catch { throw fail('mạng', 'Không nối được tới GitHub, kiểm tra mạng rồi bấm Lưu lại'); }
  if (r.ok) return r.json();
  if (r.status === 401) throw Object.assign(fail('khoá', 'Khoá GitHub sai hoặc đã hết hạn, hãy dán khoá mới'), { dead: true });
  if (r.status === 403 || r.status === 404) throw fail('khoá', 'Khoá GitHub chưa có quyền ghi (Contents: Read and write) vào kho tan-du-cua-binh-minh');
  throw Object.assign(fail('mạng', `GitHub báo lỗi ${r.status}, lát nữa bấm Lưu lại`), { status: r.status });
}
/** Thử khoá rồi mới cất. */
export async function setKey(key) {
  key = key.trim();
  if (!/^[\w-]{20,}$/.test(key)) throw fail('khoá', 'Đây không giống khoá GitHub. Khoá bắt đầu bằng github_pat_');
  const r = await call('', { key });
  if (r.permissions && !r.permissions.push) throw fail('khoá', 'Khoá này không có quyền ghi vào kho');
  put(KEY, key);
}

const base64 = (blob) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => bad(r.error); r.readAsDataURL(blob); });
/** Mã git của một file: trùng với mã trên GitHub nghĩa là y hệt. */
async function gitSha(blob) { const h = await crypto.subtle.digest('SHA-1', await new Blob([`blob ${blob.size}\0`, blob]).arrayBuffer()); return [...new Uint8Array(h)].map((v) => v.toString(16).padStart(2, '0')).join(''); }

let busy = null;
/** Đẩy bản nháp vừa lưu. force: ghi đè cả khi bản trên web đã được sửa từ nơi khác. Trả về 'mới' hoặc 'trùng'. Đang đẩy dở thì lượt sau chờ lượt trước. */
export function publish(force = false) { const go = () => push(force); return busy = busy ? busy.then(go, go) : go(); }
async function push(force) {
  const text = await file();
  if (!text) throw fail('mạng', 'Chưa có bản nháp để đẩy lên');
  const gz = await new Response(new Blob(text).stream().pipeThrough(new CompressionStream('gzip'))).blob(), sha = await gitSha(gz);
  let blob = null;
  for (let tries = 0; ; tries++) {
    const head = (await call('git/ref/heads/main')).object.sha, list = await call(`contents/${DIR}?ref=${head}`), has = (n) => list.find((f) => f.name === n)?.sha, now = has(NAME) ?? has(OLD);
    if (now === sha) { put(LAST, sha); return 'trùng'; }
    if (!force && now !== get(LAST)) throw fail('khác bản', get(LAST) ? 'Bản đồ trên web đã được sửa từ nơi khác sau lần bạn đẩy trước' : 'Lần đầu đẩy lên từ trình duyệt này: bản đồ trên web sẽ được thay bằng bản bạn đang mở');
    blob ??= (await call('git/blobs', { method: 'POST', body: { encoding: 'base64', content: await base64(gz) } })).sha;
    const { tree } = await call(`git/commits/${head}`), leaf = (n, s) => ({ path: `${DIR}/${n}`, mode: '100644', type: 'blob', sha: s });
    const next = await call('git/trees', { method: 'POST', body: { base_tree: tree.sha, tree: [leaf(NAME, blob), ...(has(OLD) ? [leaf(OLD, null)] : [])] } });
    const c = await call('git/commits', { method: 'POST', body: { message: 'Bản đồ: cập nhật từ chế độ xây dựng F2', tree: next.sha, parents: [head] } });
    // có người vừa ghi vào main chen ngang: GitHub từ chối (422), lấy đầu nhánh mới rồi làm lại
    try { await call('git/refs/heads/main', { method: 'PATCH', body: { sha: c.sha, force: false } }); } catch (e) { if (e.status === 422 && tries < 3) continue; throw e; }
    put(LAST, blob);
    return 'mới';
  }
}
