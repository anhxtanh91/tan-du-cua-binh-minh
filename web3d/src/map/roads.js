// Nhiệm vụ mở đường: mỗi nhiệm vụ mở một vùng (zones.js). Tiến độ nằm trong bản lưu (khoá road/<số vùng>), phần dựng cảnh và đánh nhau ở gates.js.
// Nhiệm vụ của vùng n chỉ nhận được khi vùng n - 1 đã mở, nên các vùng mở lần lượt theo cốt truyện. Vùng 2 mở bằng việc xong Chương 1.
import { SaveManager as S } from '../ch1/saveManager.js';
import { MQ } from '../ch2/quest.js';
import { freed } from './zones.js';

const K = 'Kael', ODO = 'Thợ đá Odo', YSOLDE = 'Bà đồng Ysolde', FAELAN = 'Sứ giả Faelan', DURGA = 'Thợ mìn Durga', EDRIC = 'Đội trưởng Edric';
const LETTER = 'item_caelor_letter', PASS = 'item_dawnlight_pass';

/**
 * giver: người giao việc, đứng ở (x, z). ask: lời giao việc; busy: lời nhắc khi đang làm; steps: các bước lần lượt:
 *   {text: dòng mục tiêu, pick: [vật cần tới lấy hay làm: {x, z, piece, after: vật thay vào khi xong, text: chữ cạnh phím F, note, foes: [[loại quái, dx, dz]]}]}
 *     có foes thì phải hạ hết quái quanh đó mới làm được;
 *   {text, talk: true, say, give}: quay lại gặp người giao việc;
 *   {text, has: vật phẩm}: chờ tới khi có vật phẩm ấy; {text, guard: true, say}: nói chuyện với lính ở chốt.
 * end: khi xong ('nổ': đá nổ tung, 'đen': màn đen một nhịp), done: câu báo. pay: vàng thưởng.
 */
export const ROADS = [
  { n: 3, name: 'Nhịp Cầu Gãy', giver: { name: ODO, sheet: 'smith', x: 84.8, z: 32.4 }, pay: 60, end: 'đen', done: 'Cầu đá phía đông Peacehaven đã nối lại.',
    wait: ['Nhịp giữa sập từ đêm đất rung. Muốn sửa phải có đá với gỗ từ phía bắc, mà ngoài bến đang loạn vì hải đăng tắt. Đợi yên đã.'],
    ask: [[ODO, 'Nhịp giữa sập từ đêm đất rung. Bên kia là Làng Lúa Vàng với đường lên Trấn Dawnlight, mà giờ chẳng ai qua được.'], [K, 'Tôi cần sang đó tìm giống lúa mì kháng độc.'], [ODO, 'Vậy giúp tôi một tay. Đá hộc ở Xóm Đá Ong, dây chão ở Xóm Lưới Gió, còn hòm đinh sắt tôi gửi ở chốt lính phía bắc. Đủ ba thứ là tôi nối lại được.']],
    busy: 'Đá hộc ở Xóm Đá Ong, dây chão ở Xóm Lưới Gió, đinh sắt ở chốt lính phía bắc.',
    steps: [
      { text: 'Lấy đá hộc (Xóm Đá Ong), dây chão (Xóm Lưới Gió) và hòm đinh (chốt lính phía bắc)', pick: [
        { x: 66, z: -186.5, piece: 'đá hộc', text: 'Lấy đá hộc', note: 'Nhận: Đá hộc đã đẽo' }, { x: -8, z: -280, piece: 'dây chão', text: 'Lấy cuộn dây chão', note: 'Nhận: Dây chão' }, { x: 40, z: -131, piece: 'hòm đinh', text: 'Lấy hòm đinh', note: 'Nhận: Hòm đinh sắt' }] },
      { text: 'Mang đồ về cho thợ đá Odo ở cầu đá phía đông Peacehaven', talk: true, say: [[ODO, 'Đủ cả. Đứng xa ra một chút, để tôi làm.']] }],
    after: 'Cầu này giờ voi đi cũng không sập.' },
  { n: 4, name: 'Đèn Trong Sương', giver: { name: YSOLDE, sheet: 'elder_f', x: 190.5, z: -310.5 }, pay: 80, done: 'Sương Blackmist đã tan. Đường sang Sylvalen mở.',
    wait: ['Bên kia sông là Blackmist. Sương ấy biết đuổi người.'],
    ask: [[YSOLDE, 'Cậu định vào Blackmist à? Sương ấy không phải sương thường. Ai bước vào cũng quay ra đúng chỗ cũ.'], [K, 'Có cách nào qua không?'], [YSOLDE, 'Ngày xưa ven sông có ba ngọn đèn dẫn đường của người Elf. Đèn cháy thì sương lui. Giờ tắt cả rồi, quanh đó lại có thứ không nên gặp. Thắp lại đủ ba ngọn, đường sẽ hiện ra.']],
    busy: 'Ba ngọn đèn nằm dọc bờ đông sông, từ đây lên tới cây cầu phía bắc.',
    steps: [{ text: 'Thắp lại ba ngọn đèn Elf dọc bờ đông sông, từ Xóm Bờ Đông lên cây cầu phía bắc', pick: [
      { x: 188, z: -408, piece: 'đèn tắt', after: 'đuốc', text: 'Thắp đèn', note: 'Ngọn đèn cháy lên. Sương lùi một quãng.', foes: [['thrall', -4, 3], ['thrall', 4, 2]] },
      { x: 220, z: -448, piece: 'đèn tắt', after: 'đuốc', text: 'Thắp đèn', note: 'Ngọn đèn cháy lên. Sương lùi một quãng.', foes: [['thrall', -4, 3], ['thrall', 4, 3], ['thrall', 0, 5]] },
      { x: 200, z: -492, piece: 'đèn tắt', after: 'đuốc', text: 'Thắp đèn', note: 'Ngọn đèn cuối cùng cháy lên.', foes: [['knight', 2, 4]] }] }],
    after: 'Ba ngọn đèn còn cháy thì sương không dám lại gần.' },
  { n: 5, name: 'Thư Của Vua Elf', giver: { name: FAELAN, sheet: 'elder_m', x: 106.5, z: -560.5 }, pay: 100, done: 'Lính Aurelia đã mở các cây cầu qua Sông Gương.',
    wait: ['Người lạ, rừng này không giữ khách lâu.'],
    ask: [[FAELAN, 'Ta mang thư của Vua Caelor ra ngoài rừng, tới bìa làng thì bị bọn săn trộm cướp mất ấn. Thư không có ấn chỉ là tờ giấy.'], [K, 'Bọn chúng ở đâu?'], [FAELAN, 'Chúng cắm trại phía bắc Sylvalen, phía đông Xóm Rêu. Lấy ấn về, ta sẽ viết thư giới thiệu cho ngươi. Trấn Dawnlight và lính ở Sông Gương đều nể dấu lá bạc.']],
    busy: 'Trại săn trộm ở phía bắc Sylvalen, phía đông Xóm Rêu.',
    steps: [
      { text: 'Lấy lại ấn lá bạc ở trại săn trộm phía bắc Sylvalen, phía đông Xóm Rêu', pick: [{ x: 260, z: -962, piece: 'hòm ấn', text: 'Lấy lại ấn', note: 'Nhận: Ấn lá bạc', camp: true, foes: [['bandit', -4, 2], ['bandit', 4, 3], ['brute', 0, 5]] }] },
      { text: 'Mang ấn về cho sứ giả Faelan ở Xóm Đèn Sương', talk: true, give: LETTER, say: [[FAELAN, 'Dấu còn nguyên. Cảm ơn ngươi, Kael.'], [FAELAN, 'Thư đây. Đưa cho lính gác cổng Trấn Dawnlight, họ sẽ cấp giấy thông hành. Có giấy ấy thì lính Sông Gương cũng cho qua.']] },
      { text: 'Đưa thư của Vua Caelor cho lính gác cổng Trấn Dawnlight để lấy giấy thông hành', has: PASS },
      { text: 'Đưa giấy thông hành cho lính Aurelia ở cầu qua Sông Gương', guard: true, say: 'Giấy của Dawnlight, có chữ của Vua Caelor nữa. Được, mở rào!' }],
    after: 'Rừng nhớ ơn ngươi.' },
  { n: 6, name: 'Đá Lở Trên Đèo', giver: { name: DURGA, sheet: 'thrain', x: 1174.5, z: -1068.5 }, pay: 120, end: 'nổ', done: 'Đèo đã thông. Đường sang miền đông mở.',
    wait: ['Đèo lấp rồi, thợ mỏ chúng tôi ngồi chơi cả tháng nay.'],
    ask: [[DURGA, 'Trận đất rung vùi luôn cái đèo. Cuốc xẻng thì ba năm chưa xong, thuốc nổ thì một buổi sáng.'], [K, 'Thuốc nổ ở đâu?'], [DURGA, 'Ba thùng chúng tôi bỏ lại lúc chạy: một ở đầu xóm, hai ở mé đường lên đèo. Đặt cả ba vào chân đống đá rồi châm ngòi. Nhớ chạy cho nhanh.']],
    busy: 'Gom ba thùng thuốc nổ rồi mang lên đống đá lở ở đèo phía bắc.',
    steps: [
      { text: 'Gom ba thùng thuốc nổ quanh Xóm Thợ Mỏ và dọc đường lên đèo', pick: [{ x: 1164, z: -1084, piece: 'thùng nổ', text: 'Lấy thùng thuốc nổ', note: 'Nhận: Thùng thuốc nổ' }, { x: 1196, z: -1158, piece: 'thùng nổ', text: 'Lấy thùng thuốc nổ', note: 'Nhận: Thùng thuốc nổ', foes: [['raider', -4, 3], ['raider', 4, 3]] }, { x: 1192, z: -1176, piece: 'thùng nổ', text: 'Lấy thùng thuốc nổ', note: 'Nhận: Thùng thuốc nổ' }] },
      { text: 'Đặt thuốc nổ vào chân đống đá lở trên đèo rồi châm ngòi', pick: [{ x: 1218, z: -1186, piece: 'ngòi nổ', text: 'Châm ngòi', note: 'Ngòi cháy xèo xèo.' }] }],
    after: 'Tiếng nổ hay nhất đời tôi đấy.' },
  { n: 7, name: 'Lá Chắn Phương Đông', giver: { name: EDRIC, sheet: 'iron_guard', x: 2606.5, z: -952.5 }, pay: 200, done: 'Lính Aethelport đã mở cổng Luỹ Đen.',
    wait: ['Đây là tiền đồn cuối cùng của loài người. Quay về đi.'],
    ask: [[EDRIC, 'Bên kia Luỹ Đen là đất quỷ. Đêm qua một toán đã lọt sang, đang đóng ở phía tây nam xóm này.'], [K, 'Tôi sẽ lo chúng. Đổi lại, cho tôi qua cổng.'], [EDRIC, 'Hạ được cả toán thì tôi tin anh sống nổi ở bên kia. Nhổ luôn cờ của chúng về đây.']],
    busy: 'Toán quỷ đóng quanh lá cờ đen, phía tây nam xóm.',
    steps: [
      { text: 'Hạ toán quỷ và nhổ lá cờ đen gần Xóm Cuối Đường', pick: [{ x: 2540, z: -904, piece: 'cờ đen', text: 'Nhổ cờ', note: 'Nhận: Lá cờ đen', foes: [['thrall', -5, 2], ['thrall', 5, 2], ['thrall', -2, 6], ['knight', 3, 6]] }] },
      { text: 'Mang lá cờ về cho đội trưởng Edric ở Xóm Cuối Đường', talk: true, say: [[EDRIC, 'Cờ của Hư Không. Anh làm được thật.'], [EDRIC, 'Mở cổng cho người này. Kael, bên kia không có ai cứu anh đâu.']] }],
    after: 'Bên kia không có ai cứu anh đâu. Đi cẩn thận.' },
];

/** Vùng nào đã mở. */
export function zoneOpen(n) { return n < 2 || (n === 2 ? S.quest(MQ) !== 'LOCKED' : !!S.flag(`zone_${n}`)); }
export const openZone = (n) => S.set_flag(`zone_${n}`, true);
/** Bước đang làm: 0 chưa nhận, 1 là bước đầu tiên; mask: những vật đã làm xong ở bước ấy. */
export const step = (n) => Number(S.g(`road/${n}/step`, 0)) || 0, mask = (n) => Number(S.g(`road/${n}/mask`, 0)) || 0;
export const setStep = (n, v) => { S.s(`road/${n}/mask`, 0); S.s(`road/${n}/step`, v); }, setMask = (n, v) => S.s(`road/${n}/mask`, v);
/** Đã tới lúc nhận nhiệm vụ mở vùng n chưa. */
export const ready = (n) => (n === 3 ? S.stage(MQ) >= 4 : zoneOpen(n - 1) || freed.has(n - 1));

const HINT = { 3: 'Hết Chương 2. Tìm thợ đá Odo ở cầu đá phía đông Peacehaven, hỏi đường sang Làng Lúa Vàng', 4: 'Tìm bà đồng Ysolde ở Xóm Bờ Đông, hỏi đường qua Rừng Blackmist', 5: 'Tìm sứ giả Faelan ở Xóm Đèn Sương, phía nam Sylvalen', 6: 'Tìm thợ mìn Durga ở Xóm Thợ Mỏ, dưới chân đèo sang miền đông', 7: 'Tìm đội trưởng Edric ở Xóm Cuối Đường, gần cổng Luỹ Đen' };
const now = (r) => { const s = r.steps[step(r.n) - 1]; return s.pick?.length > 1 ? `${s.text} (${s.pick.filter((_, i) => mask(r.n) & (1 << i)).length}/${s.pick.length})` : s.text; };
/** Dòng mục tiêu ở góc màn hình sau khi hết Chương 2. */
const nextRoad = () => ROADS.find((q) => !zoneOpen(q.n) && !freed.has(q.n));
/** Tên nhiệm vụ mở đường kế tiếp, rỗng nếu đã mở hết. */
export const currentRoad = () => nextRoad()?.name ?? '';
export function roadObjective() { const r = nextRoad(); return !r ? 'Mọi nẻo đường đã mở. Đi đâu tuỳ bạn.' : step(r.n) ? now(r) : HINT[r.n]; }
/** Các dòng cho nhật ký, cùng kiểu với ch2Journal. */
export const roadJournal = () => ROADS.filter((r) => step(r.n)).map((r) => [r.name, 'Nhiệm vụ chính · Mở đường', zoneOpen(r.n), zoneOpen(r.n) ? r.done : now(r)]);
