// Độ nét của bản di động. PC không đụng tới: game vẽ như cũ. Tự động: đo tốc độ thật lúc chơi, chậm quá thì giảm từng nấc; không tự tăng lại để hình khỏi lúc nét lúc mờ.
import { MOBILE } from './touch.js';

export const LEVELS = ['Tự động', 'Cao', 'Vừa', 'Thấp'];
/** Từng nấc di động: [DPR, cỡ shadowMap, bật phản chiếu nước]. */
const STEPS = [[1.15, 1024, true], [1.0, 1024, true], [0.9, 512, true], [0.8, 512, false], [0.7, 512, false], [0.6, 0, false]], FIXED = [0, 0, 2, 4];
const SLOW = 1000 / 42, SPAN = 1600, WARM = 2800;       // trung bình chậm hơn 42 hình/giây suốt 1.6s thì giảm ngay để giữ mượt

export class Quality {
  constructor(g) { this.g = g; this.at = 0; this.auto = true; this.t0 = 0; this.n = 0; g.ui.game = g; if (MOBILE) this.set(0); }
  choose(i) { if (!MOBILE || this.picked === i) return; this.picked = i; this.auto = !i; this.set(FIXED[i] ?? 0); }
  set(i) {
    this.at = i; this.t0 = 0;
    const { g } = this, want = new URLSearchParams(location.search).get('dpr');
    if (!want) g.setDpr(Math.min(devicePixelRatio, STEPS[i][0]));
    if (g.echo) g.echo.enabled = STEPS[i][2];
    this.shade();
  }
  shade() {
    const sun = this.g.cur?.sun, n = STEPS[this.at][1];
    if (!sun) return;
    sun.castShadow = n > 0;
    if (n <= 0 || !sun.shadow || sun.shadow.mapSize.x === n) return;
    sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null;
  }
  tick(now) {
    if (!MOBILE) return;
    const { g } = this;
    if (g.cur !== this.cur || g.loading || g.frozen || (this.last && now - this.last > 400)) { if (g.cur !== this.cur) { this.cur = g.cur; this.shade(); } this.from = now + WARM; this.t0 = 0; }
    this.last = now;
    if (!this.auto || now < this.from || g.cur?.still) return;
    if (!this.t0) { this.t0 = now; this.n = 0; return; }
    this.n++;
    if (now - this.t0 < SPAN) return;
    const slow = (now - this.t0) / this.n > SLOW;
    this.t0 = 0;
    if (slow && this.at < STEPS.length - 1) this.set(this.at + 1);
  }
}

/** Ảnh lớn đã nạp lên card đồ hoạ rồi thì bỏ bản trong bộ nhớ thường (điện thoại chỉ có chừng một hai GB cho cả trang). Chỉ dùng cho ảnh không sửa lại nữa. */
export function slimTex(t) { if (MOBILE) t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; return t; }
