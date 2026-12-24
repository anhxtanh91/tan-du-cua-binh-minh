// Trang riêng của thành phố (city.html): vào thẳng Cảng Aethelport, không qua Mở đầu và không đụng bản lưu.
import { game } from '../engine/game.js';
import { City } from '../scenes/city.js';
import { AETHELPORT } from './aethelport.js';
import { open } from './site.js';

const load = document.getElementById('load');
(async () => {
  open(AETHELPORT);
  game.init();
  game.scenes = { city: City };
  await game.go(City);
  load.style.opacity = 0;
  setTimeout(() => load.remove(), 700);
  game.running = true;
  game.run();
})().catch((e) => { console.error(e); load.textContent = 'Lỗi tải thành phố: ' + e.message; });
