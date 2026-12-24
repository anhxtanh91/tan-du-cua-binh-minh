// Trạng thái toàn cục (chuyển từ scripts/game_state.gd): đồng hồ, vật phẩm phím 1-4, cấp nâng của kiếm và kỹ năng.
import { Dict } from './gd.js';

export const ITEMS = {
  potion: { name: 'Bình Hồi Máu', desc: 'Hồi 40 máu' },
  stamina: { name: 'Bình Thể Lực', desc: 'Đầy thể lực, hồi nhanh gấp đôi trong 10 giây' },
  oil: { name: 'Dầu Đèn', desc: 'Đèn lồng sáng rộng gấp rưỡi trong 30 giây (lộ Bóng Ma từ xa)' },
  holy: { name: 'Nước Thánh', desc: 'Miễn mọi sát thương trong 5 giây' },
};

class GameState {
  constructor() { this.reset(); }
  reset() {
    this.minutes = 420;
    this.day = 1;
    this.time_speed = 1;
    this.is_night = false;
    this.items = new Dict({ potion: 2, stamina: 0, oil: 0, holy: 0 });
    this.sword_level = 0;
    this.wave_level = 0;
    this.seal_level = 0;
    this.hud = null;
  }
  has(k) { return k in this; }
  _calc_night() { return this.minutes >= 1080 || this.minutes < 360; }
}

export const GS = new GameState();
