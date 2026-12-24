// Tàn Dư Của Bình Minh — bản three.js. Mở đầu (Prologue) -> Chương 1.
import { game, Q } from './engine/game.js';
import { Prologue } from './scenes/prologue.js';
import { Woods } from './scenes/woods.js';
import { Chapter1 } from './scenes/chapter1.js';
import { SaveManager } from './ch1/saveManager.js';

const SCENES = { prologue: Prologue, woods: Woods, chapter1: Chapter1 };

async function start() {
  game.init();
  game.scenes = SCENES;
  const name = Q.get('scene') || 'prologue';
  const load = document.getElementById('load');
  let resume = Q.has('resume');
  if (!Q.has('scene') && SaveManager.has_save()) {
    load.style.display = 'none';
    game.ui.root.style.visibility = 'visible';
    game.ui.el.fade.style.opacity = 0;
    game.ui.setVisible(false);
    resume = (await game.ui.choose('Tàn Dư Của Bình Minh', '', ['Tiếp tục hành trình', 'Chơi lại từ đầu'])) === 0;
    game.ui.root.style.visibility = 'hidden';
    game.ui.el.fade.style.opacity = 1;
    game.ui.setVisible(true);
    load.style.display = '';
  }
  resume &&= SaveManager.load_game();
  await game.go(resume ? Chapter1 : SCENES[name] || Prologue, { resume });
  load.style.opacity = 0;
  setTimeout(() => load.remove(), 700);
  game.run();
}

start().catch((e) => {
  console.error(e);
  document.getElementById('load').textContent = 'Lỗi tải game: ' + e.message;
});
