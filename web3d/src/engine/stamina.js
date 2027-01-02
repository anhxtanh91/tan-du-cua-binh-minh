// Luật lướt và chạy của Kael, dùng chung cho Mở đầu (scenes/prologue.js) và các chương sau (ch1/peacehaven.js). Ngựa có luật riêng ở horse/riding.js.

/** Lướt: số giây chờ giữa hai lần, thể lực mất mỗi lần. */
export const DASH_CD = 1.2, DASH_COST = 18;
/** Thể lực mỗi giây: REGEN khi không chạy, RUN khi đang chạy. Cạn sạch thì hụt hơi, phải hồi tới AGAIN mới chạy lại được. */
const REGEN = 26, RUN = 12, AGAIN = 30;

export class Breath {
  winded = false;

  /** Thể lực mới sau dt giây. ran: khung hình trước có đang chạy không; regen: mức hồi riêng lúc này. */
  step(st, max, dt, ran, regen = REGEN) {
    st = Math.max(0, Math.min(max, st + (ran ? -RUN : regen) * dt));
    if (ran && st <= 0) this.winded = true; else if (st >= AGAIN) this.winded = false;
    return st;
  }
}
