// Tiến độ Chương 4 "Thị Trấn Quên Tên" (kịch bản: docs/chapter4/05.Chuong-4.md) đọc từ bản lưu: dòng mục tiêu, nhật ký, những cái tên Kael gọi được trong trận cuối.
import { SaveManager as S } from '../ch1/saveManager.js';
import { AT as AT3, ends3, old, sat, stage as stage3 } from '../ch3/quest.js';

export { old };
export const MQ4 = 'MQ_04_NAMELESS_TOWN', PASS = 'item_dawnlight_pass', SEAL = 'item_dawnlight_seal', LUTE = 'item_lorcan_lute', KEY = 'item_vault_key';
/** Các chặng, theo thứ tự. */
export const AT = { cổng: 0, sổ: 1, trọ: 2, sáng: 3, dấu: 4, giày: 5, thư: 6, phòng: 7, hầm: 8, dấuTrấn: 9, xong: 10 };
export const g = (k, d = false) => S.g(`ch4/${k}`, d), s = (k, v) => S.s(`ch4/${k}`, v);
export const stage = () => S.stage(MQ4);
export const to = (n) => { S.set_stage(MQ4, n); S.set_quest(MQ4, n >= AT.xong ? 'COMPLETED' : 'ACTIVE'); };
/** Lựa chọn: colm IN | OUT; joric, dorgrin, ilven SAID | KEPT; ambrose EXPOSED | USED; adela TOLD | KEPT; stake PULLED | FED. */
export const chose = (k) => g(`chose/${k}`, ''), choose = (k, v) => s(`chose/${k}`, v);
export const opened4 = () => stage3() >= AT3.xong || stage() > 0;
export const pulled = () => chose('stake') === 'PULLED', fed = () => chose('stake') === 'FED';
export const TRACES = ['joric', 'dorgrin', 'ilven'], found = () => TRACES.filter((k) => chose(k)).length;

/** Nhiệm vụ phụ: hát "Bài Hát Không Ai Viết", rào "Hàng Người Ngoài Rào". Bước: 0 chưa nhận, 4 xong. */
export const SQ4 = { hát: 'SQ_04_01_UNWRITTEN_SONG', rào: 'SQ_04_02_OUTSIDE_THE_FENCE' };
export const at4 = (k) => S.stage(SQ4[k]), ends4 = (k) => (at4(k) >= 4 && S.flag(`sq04_${SQ4[k].slice(6, 8)}_outcome`)) || '';
export const step4 = (k, n) => { S.set_stage(SQ4[k], n); S.set_quest(SQ4[k], n >= 4 ? 'COMPLETED' : 'ACTIVE'); };
export const close4 = (k, o) => { S.set_flag(`sq04_${SQ4[k].slice(6, 8)}_outcome`, o); step4(k, 4); };

/** Những cái tên Kael gọi được khi đánh Kẻ Ăn Tên: {ten, sheet, tint, strong: có người thân đang nhớ nên giằng lâu hơn, by: ai gọi cùng}. */
export function names() {
  const said = (k) => chose(k) === 'SAID', l = [
    { ten: 'LORCAN', sheet: 'lorcan', strong: ends4('hát') === 'GIVEN', by: 'Pia' },
    { ten: 'JORIC', sheet: 'porter', strong: said('joric'), by: 'Nessa' },
    { ten: 'DORGRIN', sheet: 'thrain', strong: said('dorgrin'), by: 'Garrod' },
    { ten: 'ILVEN', sheet: 'aelion', strong: said('ilven'), by: 'Hild' },
  ];
  if (chose('colm') === 'IN') l.push({ ten: 'COLM', sheet: 'colm', strong: false });
  if (chose('adela') === 'TOLD') l.push({ ten: 'ADELA', sheet: 'girl', strong: true, by: 'Halric' });
  if (ends3('vườn') || sat('vườn') >= 4) l.push({ ten: 'MƯỜI HAI NGƯỜI', sheet: 'aelion', strong: false });
  return l;
}

const TEXT = [
  'Đưa thư của Vua Caelor cho lính gác cổng Trấn Dawnlight',
  'Vào Toà Thị Chính Dawnlight ghi tên vào sổ cổng',
  'Tới Quán Trọ Ba Ngả ở phía tây quảng trường. Có người hát rong ngồi dưới Đài Ba Tộc',
  'Tới Toà Thị Chính xem lại sổ cổng',
  '',
  'Ra ngoài cổng Sylvalen gặp Runa',
  'Mang những thứ tìm được tới cho thư lại Ambrose ở Toà Thị Chính',
  'Tới nhà thị trưởng Halric, căn dinh thự còn sáng đèn trên Thềm Nhà Buôn',
  'Xuống hầm dưới Toà Thị Chính',
  'Tới Toà Thị Chính lấy giấy có dấu trấn',
];
const WHERE = { joric: 'Quán Trọ Ba Ngả', dorgrin: 'Lò Rèn', ilven: 'Đồn Vệ Binh' };
export function ch4Objective() {
  if (!opened4() || stage() >= AT.xong) return '';
  if (stage() !== AT.dấu) return TEXT[stage()];
  return `Tìm những thứ thừa ra trong trấn: ${TRACES.filter((k) => !chose(k)).map((k) => WHERE[k]).join(', ')} (${found()}/3)`;
}
const SIDE = {
  hát: ['Bài Hát Không Ai Viết', ['', 'Chuộc cây đàn của Lorcan ở Quán Bánh Xe Gãy, phía nam Trấn Dawnlight (120 vàng).', 'Mang cây đàn tới cho Pia ở Quảng Trường Ba Ngả.'], { GIVEN: 'Pia giữ cây đàn. Con bé hỏi Lorcan là ai, hỏi mãi.', SILENCED: 'Bài hát mất hẳn. Không còn ai thuộc nó, trừ Kael.' }],
  rào: ['Hàng Người Ngoài Rào', ['', 'Đêm xuống, canh trại ngoài cổng Sylvalen của Trấn Dawnlight cùng ông Fergus.', 'Ông Fergus trúng tên. Quyết định ở trại ngoài cổng.'], { OPENED: 'Người ngoài rào được vào trong. Kho chung thiếu bột tới hết tháng.', WAITED: 'Fergus chết lúc gần sáng, tay còn nắm tờ đơn xin giấy.' }],
};
/** Các dòng nhật ký của mười chuỗi nhiệm vụ phụ (chains/index.js tự thêm vào). */
export const ROWS4 = [];
export function ch4Journal() {
  if (!opened4()) return [];
  const over = stage() >= AT.xong;
  return [['Thị Trấn Quên Tên', 'Nhiệm vụ chính · Chương 4', over, over ? (pulled() ? 'Cây cọc đã nhổ. Dawnlight nhớ lại tất cả, và rào không còn gì giữ.' : 'Cây cọc đã nghẹn cái tên KAEL. Dawnlight yên, và không nhớ mình đã quên ai.') : ch4Objective()],
    ...Object.keys(SIDE).filter((k) => at4(k)).map((k) => { const [name, steps, ends] = SIDE[k], end = at4(k) >= 4; return [name, 'Nhiệm vụ phụ · Chương 4', end, end ? ends[ends4(k)] : steps[at4(k)]]; }), ...ROWS4.flatMap((f) => f())];
}
