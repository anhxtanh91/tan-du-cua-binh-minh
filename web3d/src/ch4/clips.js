// Các cảnh của Chương 4 cho trang xem lại (ch3/gallery.js). t: tên cảnh, sub: các kiểu [nút, câu Kael chọn, chuẩn bị], at: chặng, go: tới chỗ diễn, run: hàm diễn.
import { SaveManager as S } from '../ch1/saveManager.js';
import { endClip } from './ending.js';
import { CLIPSC } from './chains/index.js';
import { AT, PASS, choose, s, step4, to } from './quest.js';
import { sideClip } from './sides.js';
import { CAMP4, page, townClip } from './town.js';

const room = (zone) => async (c) => { page(c); await c.enter(zone); }, spot = (dx, dz) => (c) => { const p = c.city(dx, dz); return c.carry(p.x, p.z); }, town = (k) => (c) => townClip[k](c);
const three = (v) => { for (const k of ['joric', 'dorgrin', 'ilven']) choose(k, v); };
export const ready4 = (at) => { S.s('ch4/mới', 1); S.give_item(PASS); to(at); };
export const CLIPS4 = [
  { t: 'Mực không khô', at: AT.sổ, go: room('dl_hall'), run: town('register'), sub: [['Ghi tên Colm', 0], ['Để Colm ngoài sổ', 1]] },
  { t: 'Người hát rong và cái bát thừa', at: AT.trọ, go: spot(-1, 14), run: town('minstrel'), set: () => choose('colm', 'OUT') },
  { t: 'Dòng trắng', at: AT.sáng, go: room('dl_hall'), run: town('blank') },
  { t: 'Chiếc nhẫn', at: AT.dấu, go: room('dl_inn'), run: town('ring'), sub: [['Nói ra', 0], ['Im lặng', 1]] },
  { t: 'Cái đe thấp', at: AT.dấu, go: room('dl_forge'), run: town('anvil'), sub: [['Nói ra', 0], ['Im lặng', 1]] },
  { t: 'Móc mũ thứ ba mươi mốt', at: AT.dấu, go: room('dl_guard'), run: town('helmet'), sub: [['Nói ra', 0], ['Im lặng', 1]] },
  { t: 'Chiếc giày', at: AT.giày, go: spot(CAMP4[0] + 1, CAMP4[1] + 3), run: town('runa'), set: () => choose('colm', 'IN') },
  { t: 'Tờ giấy trong tay áo', at: AT.thư, go: room('dl_hall'), run: town('paper'), sub: [['Đưa Ambrose đi cùng', 0], ['Chỉ lấy chìa khoá', 1]] },
  { t: 'Căn phòng khoá', at: AT.phòng, go: room('dl_manor'), run: town('nursery'), sub: [['Nói về Adela', 0], ['Giấu ông ta', 1], ['Hild ập vào', 1, () => { choose('ambrose', 'USED'); s('hild', false); }]], set: () => choose('ambrose', 'EXPOSED') },
  { t: 'Cây cọc và buổi sáng', at: AT.hầm, go: room('dl_vault'), run: (c) => endClip.vault(c), sub: [['Nhổ cọc', 0], ['Nhổ cọc, đã giấu ba cái tên', 0, () => three('KEPT')], ['Cho cọc ăn tên KAEL', 1], ['Cho ăn, ký ức đã mất từ trước', 1, () => S.s('ch3/chose/memory', 'KAEL')]], set: () => { three('SAID'); choose('adela', 'TOLD'); } },
  { t: 'Dấu trấn', at: AT.dấuTrấn, go: room('dl_hall'), run: (c) => endClip.stamp(c), sub: [['Halric đóng dấu', 0, () => choose('adela', 'KEPT')], ['Ambrose đóng thay', 0, () => choose('adela', 'TOLD')]], set: () => choose('stake', 'PULLED') },
  { t: 'Phụ: cây đàn của Lorcan', at: AT.dấu, go: spot(-3, 12), run: (c) => sideClip.pia(c), sub: [['Đưa cho Pia', 0], ['Đừng hát nữa', 1]], set: () => step4('hát', 2) },
  { t: 'Phụ: ông Fergus', at: AT.dấu, night: true, go: spot(CAMP4[0] + 1, CAMP4[1] + 3), run: (c) => sideClip.fergus(c), sub: [['Mở kho chung', 0, () => S.add('kael_status/gold', 500)], ['Canh tới sáng', 1]], set: () => step4('rào', 2) },
  ...CLIPSC,
];
