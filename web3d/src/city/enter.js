// Vào thẳng một thành phố đứng riêng, không qua Mở đầu và không đụng bản lưu.
import { game } from '../engine/game.js';
import { City } from '../scenes/city.js';
import { open } from './site.js';

export async function enter(site, what) {
  const load = document.getElementById('load');
  try {
    open(site);
    game.init();
    game.scenes = { city: City };
    await game.go(City);
    load.style.opacity = 0;
    setTimeout(() => load.remove(), 700);
    game.running = true;
    game.run();
  } catch (e) { console.error(e); load.textContent = `Lỗi tải ${what}: ${e.message}`; }
}
