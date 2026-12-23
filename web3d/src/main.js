// Tàn Dư Của Bình Minh — bản three.js. Mở đầu (Prologue) -> Chương 1.
import { game, Q } from './engine/game.js';
import { Prologue } from './scenes/prologue.js';
import { Woods } from './scenes/woods.js';
import { World } from './scenes/world.js';

const SCENES = { prologue: Prologue, woods: Woods, world: World };

async function start() {
  game.init();
  game.scenes = SCENES;
  const name = Q.get('scene') || 'prologue';
  await game.go(SCENES[name] || Prologue);
  const load = document.getElementById('load');
  load.style.opacity = 0;
  setTimeout(() => load.remove(), 700);
  game.run();
}

start().catch((e) => {
  console.error(e);
  document.getElementById('load').textContent = 'Lỗi tải game: ' + e.message;
});
