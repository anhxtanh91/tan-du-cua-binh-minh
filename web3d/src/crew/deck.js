// Thủy thủ đứng trên boong khi Kael ra khơi, thỉnh thoảng nói một câu. sea/voyage.js gọi mỗi khung hình.
import { Actor } from '../map/actor.js';
import { SEA } from '../map/sea.js';
import { SHEET, TINT } from './crew.js';
import { STEP, crewGifts, g, s } from './quest.js';

/** Chỗ đứng trên tàu, tính theo phần của chiều dài và bề ngang thân: dọc tàu, ngang tàu. */
const SPOT = { halvard: [-0.26, 0.24], petra: [0.02, -0.22], bodin: [-0.12, 0.2], inga: [0.33, 0] };
const LINE = {
  start: [['halvard', 'Thả dây lái! Buồm ăn gió rồi đấy.'], ['petra', 'Đừng ai đốt đèn gần chỗ tôi.'], ['bodin', 'Ván số bốn kêu. Để tôi coi.'], ['inga', 'Biển trống. Chưa có ai.']],
  see: [['inga', 'Buồm lạ! Mạn trước!'], ['petra', 'Chĩa mạn tàu vào nó. Tôi lo phần còn lại.']],
  hurt: [['bodin', 'Nước vào khoang! Tôi đang bít.'], ['halvard', 'Quay mũi! Đừng phơi mạn ra cho nó.']],
  tail: [['halvard', 'Xuôi gió! Để nguyên lái, nó tự chạy.'], ['inga', 'Gió đẩy sau lưng rồi.']],
  head: [['halvard', 'Ngược gió. Chạy chéo đi, đừng chĩa thẳng mũi vào.'], ['bodin', 'Ngược gió thì ván kêu dữ lắm.']],
  kill: [['petra', 'Trúng khoang thuốc rồi.'], ['inga', 'Bảy người dưới nước. Sáu.'], ['bodin', 'Vớt ván đi, còn dùng được.'], ['halvard', 'Hồi xưa tôi được thưởng rượu vì việc này.']],
};

export class Deck {
  constructor(c) { this.c = c; this.men = {}; this.wait = 0; }
  /** Bắt đầu một chuyến. */
  board() { this.gifts = crewGifts(); this.list = this.gifts.list; this.told = {}; this.wait = 2.6; this.next = 'start'; return this.gifts; }
  say(kind) { if (this.wait > 0 || !this.list?.length) return; const l = LINE[kind].filter(([id]) => this.list.includes(id)); if (!l.length) return; const n = this.told[kind] = (this.told[kind] ?? Math.floor(Math.random() * 4)) + 1, [id, t] = l[n % l.length]; this.wait = 7; this.c.ch.realm.say(this.men[id], t, 3.6); }
  /** Đặt từng người lên boong tàu me của chuyến đi v. */
  update(v, dt) {
    const { me } = v, c = Math.cos(me.h), n = Math.sin(me.h), roll = me.body.rotation.x;
    for (const id of this.list ?? []) {
      const a = this.men[id] ??= new Actor(this.c.h, { sheet: SHEET[id], tint: TINT[id], x: 0, z: 0 }), [u, w] = SPOT[id], q = me.at(me.L * u, me.W * w);
      a.x = -q.x; a.z = q.z; a.afloat = me.H * (me.id === 'haiau' ? 0.62 : 0.66) + (id === 'inga' ? 0.5 : id === 'halvard' ? 0.35 : 0) - SEA + me.body.position.y - Math.sin(roll) * me.W * w;
      const f = id === 'inga' ? [c, n] : id === 'petra' ? [n, -c] : [-n, c];
      a.dir = this.c.h._vec_to_dir8({ x: -f[0], y: f[1], length: () => 1 });
      a.draw(dt, !(v.over && !v.docking));
    }
    if (!dt || v.over) return;
    this.wait -= dt;
    if (this.next && this.wait <= 0) { this.say(this.next); this.next = null; }
    if (v.foes.some((f) => f.mad && f.sunk === undefined)) { if (!this.saw) { this.saw = true; this.say('see'); } } else this.saw = false;
    const a = me.air > 1.1 ? 'tail' : me.air < 0.9 ? 'head' : null; this.calm = (this.calm ?? 20) - dt; if (a && a !== this.air && this.calm < 0 && me.v > 4) { this.air = a; this.calm = 50; this.say(a); }
    if (me.hp < (this.hp ?? me.hp) - 6) this.say('hurt'); this.hp = me.hp;
  }
  /** Một tàu cướp vừa chìm. */
  kill() { this.wait = Math.min(this.wait, 0); this.say('kill'); if (g('stage') === STEP.SAIL) { s('stage', STEP.HOME); return true; } return false; }
  hide() { for (const a of Object.values(this.men)) a.draw(0, false); this.hp = undefined; this.saw = false; }
  free() { for (const a of Object.values(this.men)) a.free(); }
}
