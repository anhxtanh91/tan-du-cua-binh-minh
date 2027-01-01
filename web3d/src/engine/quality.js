// Độ nét của bản di động. PC không đụng tới: game vẽ như cũ. Tự động: đo tốc độ thật lúc chơi, chậm quá thì giảm từng nấc; không tự tăng lại để hình khỏi lúc nét lúc mờ.
import { MOBILE } from './touch.js';

export const LEVELS = ['Tự động', 'Cao', 'Vừa', 'Thấp'];
/** Từng nấc: [số điểm ảnh vẽ cho một điểm màn hình, cỡ bóng đổ]. */
const STEPS = [[1.5, 2048], [1.25, 2048], [1, 2048], [1, 1024], [0.8, 1024], [0.65, 1024]], FIXED = [0, 0, 2, 4];
const SLOW = 1000 / 38, SPAN = 2500, WARM = 6000;       // trung bình chậm hơn 38 hình một giây suốt SPAN mili giây thì giảm; cảnh vừa mở thì chờ WARM cho máy dịch xong hình

export class Quality {
  constructor(g) { this.g = g; this.at = 0; this.auto = true; this.t0 = 0; this.n = 0; g.ui.game = g; }
  choose(i) { if (!MOBILE || this.picked === i) return; this.picked = i; this.auto = !i; this.set(FIXED[i] ?? 0); }
  set(i) {
    this.at = i; this.t0 = 0;
    const { g } = this, want = new URLSearchParams(location.search).get('dpr');
    if (!want) g.setDpr(Math.min(devicePixelRatio, STEPS[i][0]));
    this.shade();
  }
  shade() {
    const sun = this.g.cur?.sun, n = STEPS[this.at][1];
    if (!sun?.shadow || sun.shadow.mapSize.x === n) return;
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
