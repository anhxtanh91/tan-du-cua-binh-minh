// Tàn Dư Của Bình Minh — bản three.js. Mở đầu (Prologue) -> Chương 1.
import { game, Q } from './engine/game.js';
import { MOBILE } from './engine/touch.js';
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
  let resume = Q.has('resume'), edit = Q.has('edit'), view = Q.has('xem');
  // F2 ở màn hình đầu, lúc đang tải hoặc trong Mở đầu: vào thẳng chế độ xây dựng (Chương 1 tự xử lý F2 của nó)
  addEventListener('keydown', (e) => {
    if (e.code !== 'F2' || e.repeat || game.cur instanceof Chapter1) return;
    e.preventDefault();
    edit = true;
    if (game.running) game.edit();
    else if (game.ui.menu) { game.ui.menu.opened = 0; game.ui.pick(true); }
  }, true);
  if (!Q.has('scene') && !edit && !view && SaveManager.has_save()) {
    load.style.display = 'none';
    game.ui.root.style.visibility = 'visible';
    game.ui.el.fade.style.opacity = 0;
    game.ui.setVisible(false);
    resume = await game.ui.choose('Tàn Dư Của Bình Minh', '', ['Tiếp tục hành trình', 'Chơi lại từ đầu', 'Xem lại cảnh phim', ...(MOBILE ? [] : ['Chế độ xây dựng (F2)'])]);
    view = resume === 2; if (resume === 3) edit = true;
    resume = resume === 0;
    game.ui.root.style.visibility = 'hidden';
    game.ui.el.fade.style.opacity = 1;
    game.ui.setVisible(true);
    load.style.display = '';
  }
  resume = !edit && !view && resume && SaveManager.load_game();
  await game.go(resume || edit || view ? Chapter1 : SCENES[name] || Prologue, { resume, edit, view });
  if (edit && !(game.cur instanceof Chapter1 && game.cur.args.edit)) await game.edit();
  load.style.opacity = 0;
  setTimeout(() => load.remove(), 700);
  game.running = true;
  game.run();
}

start().catch((e) => {
  console.error(e);
  document.getElementById('load').textContent = 'Lỗi tải game: ' + e.message;
});
