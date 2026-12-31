// Mọi nhiệm vụ đã nhận, cho Nhật ký (gameMenu.js) và dòng nhiệm vụ ở góc phải màn hình (hud.js).
// Người chơi chọn trong Nhật ký nhiệm vụ nào hiện ở góc; chưa chọn, hoặc nhiệm vụ đã chọn vừa xong, thì là nhiệm vụ chính.
import { SaveManager as S } from './saveManager.js';
import { ch2Journal, opened } from '../ch2/quest.js';
import { currentRoad } from '../map/roads.js';
import { seaQuest } from '../sea/quest.js';
import { crewQuest } from '../crew/quest.js';
import { horseQuest } from '../horse/store.js';

const CH1 = 'Lời Nguyện Cầu Mục Rữa', KEY = 'tracked_quest';
/** Nhiệm vụ phụ Chương 1: [tên, bước xong, việc cần làm ở từng bước]. */
const SIDE = {
  sq01: ['Trái Tim Rừng Dawnlight', 3, ['', 'Tìm Đá Tâm Dương ở Rừng Thiêng, phía tây Rừng Dawnlight.', 'Quay về gặp Garan ở nhà phía tây lò rèn.']],
  sq02: ['Giếng Nước Lời Thề Vỡ', 4, ['', 'Tới giếng cổ ở bìa nam Rừng Dawnlight, tìm dấu vết của Clara.', 'Lần theo dấu giày đinh tới trại cướp phía đông giếng, hoặc chờ ở giếng từ 20:00 tới 04:00.', 'Quay về Làng Peacehaven gặp Julian.']],
  sq03: ['Kho Lương Thực Mùa Đông', 3, ['', 'Tìm chiếc xe lật trên đường mòn phía đông Rừng Dawnlight.', 'Quay về báo tin cho Bramwell.']],
  sq04: ['Kẻ Canh Gác Nghĩa Trang Đêm', 3, ['', 'Gặp Lão Mort để canh nghĩa trang lúc nửa đêm.', 'Tới ngôi mộ mới đắp, xem ai đang đào.']],
  sq05: ['Mật Đen', 3, ['', 'Qua cầu trong Rừng Dawnlight, đi tiếp về phía tây theo lối Rừng Thiêng. Theo đàn ong rẽ lên phía bắc để tìm gốc sồi mục và hạ Ong Chúa.', 'Mang mật đen và sáp sạch về chòi Orin ở vườn ong phía đông nam.']],
  sq06: ['Dấu Sắt Bên Suối', 4, ['', 'Nhặt ba mảnh giáp có huy hiệu lạ dọc bờ suối phía tây Haldor.', 'Hạ Sinh Vật Rìa Suối ở mảnh giáp cuối.', 'Quay lại chỗ Haldor gần ao phía tây nam.']],
};
function ended(side, k) {
  const q = side.sq(k);
  if (k === 'sq06') return (q === 'SHARE' ? 'Men bờ suối trước cổng trấn về tây, qua cầu tới cảng. Hải đăng phía tây. ' : '') + 'Câu cá ở suối và biển. Bán cá cho Haldor.';
  if (k === 'sq05') return { BURN: 'Đã đốt tổ ong. Kháng Độc +5% vĩnh viễn. Ong nhà của Orin chết theo.', KEEP: 'Đã giữ mật đen. Mục rữa +1.', MOVE: 'Orin đã chuyển về gần quảng trường. Tên lão nằm trong sổ của làng.' }[q] || 'Đã hoàn thành.';
  return 'Đã hoàn thành.';
}

/** Danh sách nhiệm vụ: {name, main, desc: loại, text: việc cần làm, done}. main: nhiệm vụ chính hay phụ. */
export function quests(h) {
  const out = [], mq = S.quest('MQ_01_ROTTING_PRAYER'), over = ['DONE', 'COMPLETED'].includes(mq);
  const add = (name, desc, done, text) => out.push({ name, main: desc.startsWith('Nhiệm vụ chính'), desc, done: !!done, text });
  add(CH1, 'Nhiệm vụ chính · Chương 1', over, over ? 'Đã hoàn thành.' : h._objective_text());
  for (const q of ch2Journal()) add(...q);
  for (const [k, [name, end, steps]] of Object.entries(SIDE)) { const s = h._side?.st(k) ?? 0; if (s > 0) add(name, 'Nhiệm vụ phụ · Chương 1', s >= end, s >= end ? ended(h._side, k) : steps[s]); }
  const pass = S.has_item('item_dawnlight_pass'), letter = S.has_item('item_caelor_letter');
  if (pass || letter || S.flag('dawnlight_refused')) add('Giấy vào Trấn Dawnlight', 'Nhiệm vụ phụ', pass, pass ? 'Đã có giấy thông hành, vào được cả bốn cổng.' : letter ? 'Mang thư của Vua Caelor tới lính gác ở bất kỳ cổng nào của Trấn Dawnlight.' : 'Lính gác chỉ cấp giấy cho người có thư giới thiệu của Vua Caelor. Tìm đường tới Sylvalen, thành phố của người Elf, và xin nhà vua một lá thư.');
  const sea = seaQuest(), crew = crewQuest(), horse = horseQuest();
  if (sea) add(sea.name, 'Nhiệm vụ phụ · Bến Thuyền Gió', sea.done, sea.text);
  if (crew) add(crew.name, 'Nhiệm vụ phụ · Bến Thuyền Gió', crew.done, crew.text);
  if (horse) add(horse.name, 'Nhiệm vụ phụ · Ngựa hoang và trường đua', horse.done, horse.text);
  // giữa hai nhiệm vụ chính (nhiệm vụ kế chưa nhận) vẫn có một dòng cho mạch chính để chọn lại được
  if (!out.some((q) => q.main && !q.done)) add((opened() && currentRoad()) || 'Hành trình của Kael', 'Nhiệm vụ chính', false, h._objective_text());
  return out.sort((a, b) => b.main - a.main);
}

/** Nhiệm vụ đang hiện ở góc màn hình: {name, main, text}. */
export function tracked(h, list = quests(h)) {
  const id = S.g(KEY, ''), q = id && list.find((o) => o.name === id && !o.done);
  if (q) return q;
  const mains = list.filter((o) => o.main && !o.done), text = h._objective_text();
  return mains.find((o) => o.text === text) ?? mains[0];
}
export const track = (name) => S.s(KEY, name);
