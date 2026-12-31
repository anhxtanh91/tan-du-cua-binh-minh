// Lời thoại, lựa chọn và cảnh phim của "Bốn Chỗ Trên Boong". c: Crew (crew.js). Lựa chọn nào cũng có người phải trả giá, và đổi thứ gì đó ngoài khơi (quest.js, crewGifts).
import { SaveManager as S } from '../ch1/saveManager.js';
import { seaShot } from '../engine/audio.js';
import { SEA } from '../map/sea.js';
import { shipModel } from '../sea/ships.js';
import { COFFIN, FIRE, POWDER } from './crew.js';
import { CREW, HANDS, IN, STEP, aboard, at, crewQuest, g, gathered, go, s } from './quest.js';

const TO = 'Ông cụ Torvin', K = 'Kael', HA = 'Halvard', PE = 'Petra', BO = 'Bodin', IN_ = 'Inga', LE = 'Leif', SK = 'Skarn', MA = 'Marit', HK = 'Hask', KID = 'Đứa nhỏ';
const spot = ([x, z]) => ({ x, z }), told = () => g('told', false);
const tell = (c, text = crewQuest()?.text) => { if (text) c.h._toast(text); };
/** Một người nhận lời lên tàu. */
function join(c, id) { go(id, IN); s(`on/${id}`, true); c.save(); c.h._toast(`${{ petra: PE, bodin: BO, inga: IN_ }[id]} sẽ chờ ở xưởng tàu`); if (gathered()) tell(c); }

// ------------------------------------------------------------ Tàu xong mà chưa đủ người
/** Torvin báo chưa ra khơi được rồi chỉ Halvard. mid: việc làm lúc màn đen (tàu mới hạ thuỷ), name: tên tàu mới. */
export const needHands = (c, mid, name) => c.scene(async () => {
  const { harbour } = c.ch, at = c.site('halvard');
  await c.black(() => { mid?.(); const p = c.h._player.position; p.x = at.x - 4.6; p.z = at.z + 2; p.y = c.ch.physics.groundAt(p.x, p.z, 6, 10) ?? p.y; });
  if (name) c.h._toast(`Tàu ${name} đã hạ thuỷ, đang đậu cạnh bãi!`);
  harbour.old.hidden = true;
  try {
    await c.play(at, async (f) => {
      const o = f.extra('oldman2', -3.2, 1.3, { dir: [-1, 0.3] }), a = f.take('halvard'); f.kael(-4.7, 1.9, 1, -0.3); f.face(a, 0.3, 1);
      f.view([-2.4, 2.5, 9.6], [-2.4, 1.6, -0.6]); await c.wait(1.1);
      await c.say([TO, `${name ? `${name} của cậu đó.` : 'Tàu thì xong rồi.'} Mà chưa ra khơi được đâu.`], [K, 'Còn thiếu gì nữa?'], [TO, 'Thiếu người. Cậu giữ bánh lái thì ai kéo buồm, ai nhồi pháo, thủng vỏ thì ai vá?'], [K, 'Kiếm thủy thủ ở đâu bây giờ?']);
      f.face(o, 1, -0.2); await c.wait(0.5); await f.pan([0.9, 1.7, 4.6], [0.1, 1, 0], 1.6); await c.wait(0.7);
      await c.say([TO, 'Halvard. Thủy thủ giỏi dọc bờ biển này lão biết mặt hết. Cậu qua mà hỏi.']);
      f.view([-2.6, 1.8, 5.6], [-3.6, 1.05, 1.4]); f.face(o, -1, 0.3); await c.wait(0.5);
      await c.say([K, 'Sao ông không gọi lão lại đây?'], [TO, 'Ta chưa nói với lão câu nào, mà cũng không định nói. Hỏi xong rồi cậu sẽ hiểu.']);
    });
  } finally { harbour.old.hidden = false; }
  s('sent', true); c.save(); tell(c);
});

// ------------------------------------------------------------ Halvard
export const halvardTalk = (c) => c.scene(async () => {
  const st = g('stage');
  if (st === STEP.MEET) return c.say([HA, told() ? 'Cậu nói tên tôi ra rồi à? Họ... thôi, khoan kể.' : 'Cứ đi đi. Tôi ngồi đây trông tàu cho.']);
  if (st > STEP.MEET) return c.say([HA, aboard('halvard') ? (st >= STEP.DONE ? 'Dây khô rồi, buồm vá rồi. Lúc nào cậu đi tôi cũng đi được.' : 'Ba người trên boong, một người ở bánh lái. Đi thôi, kẻo hết con nước.') : 'Nút thòng lọng thì đừng buộc ở mũi. Nhớ chừng đó là đủ.']);
  await c.say([HA, g('sent', false) ? 'Lão Torvin chỉ cậu sang chứ gì. Lão không thèm nhìn tôi, mà cần người thì lại nhớ ra tôi.' : 'Tàu đẹp. Mà một mình cậu thì chưa ra khỏi vịnh được đâu. Tôi đứng đây nhìn ba hôm rồi, sốt cả ruột.'], [K, 'Ông là ai?'], [HA, 'Halvard. Hai mươi năm làm thủy thủ trưởng cho hạm đội Aethelport. Tai này mất ở đó, lương cũng mất ở đó.'], [HA, 'Quanh đây có ba người giỏi nhất tôi từng thấy. Petra bắn pháo. Bodin vá tàu. Inga thấy cột buồm trước khi nó nhô lên khỏi mặt biển.'], [K, 'Sao ông không tự đi gọi họ?']);
  await c.play(c.site('halvard'), async (f) => {
    const a = f.take('halvard'); f.kael(-1.3, 0.7, 1, -0.4); f.face(a, -0.7, 0.6); f.view([1.3, 1.7, 3.4], [-0.2, 0.95, 0.1]); await c.wait(0.7);
    const b = f.prop('sổ tên', 0.02, 0.72, 0.36); b.rotation.x = 0.5; f.sfx('paper', 0.6); await f.pan([0.5, 1.75, 2.2], [0, 0.95, 0.3], 1.3); await c.wait(0.5);
    await c.say([HA, 'Vì chính tôi lôi họ lên tàu. Nửa đêm, bao tải trùm đầu, mỗi đầu người Hội Đồng trả ba đồng bạc. Sổ này có sáu mươi mốt cái tên.']);
    f.view([1.3, 1.7, 3.4], [-0.2, 0.95, 0.1]);
    const i = await c.ask('Tôi sẽ nói thẳng với họ là ông sai tôi tới.', 'Tôi sẽ không nhắc tới tên ông.', 'Để khi khác.');
    if (i === 2) return;
    s('told', i === 0); s('stage', STEP.MEET); c.save();
    await c.say([HA, i === 0 ? 'Vậy thì đứng cách họ ba bước mà nói.' : 'Ừ. Lần nào tôi cũng tự bảo vậy là dễ hơn. Sáu mươi mốt lần.']);
  });
  if (g('stage') === STEP.MEET) { c.h._toast(`Nhật ký: ${CREW}`); }
});

// ------------------------------------------------------------ Petra và mười thùng thuốc súng
export const petraTalk = (c) => c.scene(async () => {
  const P = spot(POWDER);
  if (at('petra') === 2) return rescue(c);
  if (at('petra') === 0) {
    await c.play(P, async (f) => {
      const pe = f.take('petra'), le = f.take('leif'), sk = f.take('skarn'); f.take('tên cướp 1'); f.take('tên cướp 2');
      f.kael(-0.2, 5.6, 0.6, -1); f.face(pe, -0.3, 1); f.view([3.6, 2.5, 10.4], [1.2, 1.1, 2.6]); await c.wait(1.1);
      await c.say([PE, 'Đứng đó. Trong người có lửa thì vứt xuống. Sau lưng tôi là bốn mươi thùng thuốc súng.'],
        ...(told() ? [[K, 'Halvard sai tôi tới tìm chị.'], [PE, 'Lão còn sống à. Tối đó tôi ra lò bánh, lão trùm bao lên đầu tôi. Bảy năm sau tôi mới về tới nhà. Trong nhà là người khác ở.']] : [[K, 'Tôi cần một người bắn pháo.'], [PE, 'Ai bảo cậu tôi biết bắn pháo?'], [K, 'Người ta đồn.'], [PE, 'Người ta nào? Thôi, để sau.']]));
      f.face(pe, 1, 0.3); await f.pan([6.4, 2.1, 10.2], [9.4, 0.9, 5.2], 1.8); await c.wait(0.5);
      f.face(sk, -1, -0.1); await c.say([SK, 'Mười thùng, bà chị. Mấy ông ngoài khơi trả giá tốt lắm. Giao thiếu một thùng, tôi trả thằng bé thiếu một ngón.']);
      f.view([7.3, 1.35, 7.7], [8.5, 0.72, 5.4]); await c.wait(1.3); f.view([3.6, 2.5, 10.4], [1.2, 1.1, 2.6]); f.face(pe, -0.3, 1);
      await c.say([PE, 'Thằng Leif phụ việc cho tôi, mười hai tuổi. Còn hầm đá Xóm Đá Ong thì sống nhờ số thuốc này. Đưa chúng là chúng bắn thuyền dân. Không đưa thì...']);
      go('petra', 1);
    });
    if (g('stage') !== STEP.MEET) return;
  } else await c.say([PE, 'Chúng còn đứng đó. Cậu nghĩ ra cách nào chưa?']);
  const i = await c.ask('Giao đủ mười thùng. Đưa thằng bé về đã.', 'Châm lửa đi. Cháy hết thì chẳng ai lấy được gì.', 'Để tôi nghĩ thêm.');
  if (i === 2) return;
  if (i === 0) {
    await c.play(P, async (f) => {
      const pe = f.take('petra'), le = f.take('leif'), sk = f.take('skarn'), a = f.take('tên cướp 1'), b = f.take('tên cướp 2');
      f.kael(-0.4, 5.2, 1, -0.2); f.view([5.8, 3, 12.2], [5.4, 0.8, 3.6]);
      const kegs = [f.prop('thùng thuốc', 5.8, 0, 2.6), f.prop('thùng thuốc', 6.6, 0, 2.9)];
      await Promise.all([f.walk(a, 5.8, 3.4, 2), f.walk(b, 6.7, 3.6, 2)]);
      const haul = (m, w, x, z) => { const lift = () => { m.position.set(w.x, f.o.y + 0.75, w.z + 0.12); }; m.userData.tick = lift; return f.walk(w, x, z, 1.5); };
      f.sfx('woodSlam', 0.4); f.face(sk, -1, 0);
      await Promise.all([haul(kegs[0], a, 10.6, 3.6), haul(kegs[1], b, 11.6, 3.7), c.wait(1).then(() => f.walk(le, 2.3, 3.6, 1.5))]);
      f.face(le, -1, 0); f.face(pe, 1, 0.1); f.view([3.2, 1.5, 6.4], [1.8, 0.8, 3.2]); await c.wait(0.4); f.kneel(pe); await c.wait(0.5);
      await c.say([PE, 'Xoè tay ra. Đếm.'], [LE, 'Đủ mười ạ.']); f.kneel(pe, false); f.face(pe, -0.3, 1);
      await c.say([PE, 'Số thuốc đó sẽ bắn vào cậu trước tiên. Cậu biết chứ?'], [K, 'Biết.'], [PE, 'Vậy tôi phải lên tàu cậu mà bắn trả thôi. Leif, giữ chìa khoá.']);
    });
    s('powder', 'GIVEN'); S.add_axis('light_zeal', -1); return join(c, 'petra');
  }
  await c.play(P, async (f) => {
    const pe = f.take('petra'), le = f.take('leif'), sk = f.take('skarn'); f.take('tên cướp 1'); f.take('tên cướp 2');
    f.kael(3.6, 5.2, 1, 0); f.face(pe, 0, -1); f.view([3.2, 2, 8.6], [1.2, 1, 2.4]); await c.wait(0.4);
    const t = f.torchAttach(pe); f.sfx('ember', 0.8); await c.wait(1); await c.say([PE, 'Bảy năm mới dựng lại được cái nhà này.']);
    f.torches = []; await f.throwObj(t, [1.5, 1.1, 3], [0.4, 1.2, 0.4], 1.1, 0.6); f.drop(t);
    const run = f.walk(pe, 4.4, 7.4, 3.6); await c.wait(0.8); f.view([6, 3.6, 17], [2, 1.4, 2]); await run;
    boom(c, f); s('powder', 'BURNED'); go('petra', 2); c.build(c.sign()); await c.wait(0.35); boom(c, f, 2.4); f.kneel(pe); for (const [x, z] of [[-1.6, -0.6], [0.9, 0.5], [2, -1]]) f.prop('ngọn lửa lớn', x, 0, z).scale.setScalar(0.8); await c.wait(0.7); boom(c, f, -1.8);
    await c.wait(1.2); f.kneel(pe, false); f.face(sk, -1, 0); f.view([11.6, 1.9, 9.4], [9, 0.9, 5.2]); await f.walk(le, 4.8, 8.6, 3.4); await c.say([SK, 'Đồ điên! Con mụ điên! Giết hết cho tao!']);
  });
  c.save(); await rescue(c);
});
function boom(c, f, x = 0) { seaShot('gun', 1); f.sfx('treeFall', 0.7, 1.4); f.flash([1, 0.72, 0.36], 0.75, 0.7); f.shake(0.32, 0.7); for (const [dx, y, r] of [[0, 1.2, 3], [1.2, 2.2, 2.4], [-1.2, 1.8, 2.4]]) f.puff(x + dx, y, 0.4, [1.5, 0.7, 0.24], 26, r * 1.5); f.puff(x, 2.6, 0, [0.2, 0.18, 0.17], 30, 5); f.lamp(x, 2, 1, 5, 18, [1, 0.6, 0.25]); }
async function rescue(c) {
  const [x, z] = POWDER;
  if (!await c.waves([[['raider', x + 9, z + 4], ['bandit', x + 9, z + 7], ['bandit', x + 12, z + 5]], [['brute', x + 13, z + 1], ['raider', x + 12, z + 8]]], { x: x + 5, z: z + 5 }, 42)) { c.h._toast('Bọn của Skarn vẫn còn quanh nền nhà cháy.'); return; }
  await c.play(spot(POWDER), async (f) => {
    const pe = f.take('petra'), le = f.extra('boy2', 2.6, 3.9, { dir: [-1, -0.2] }); f.kael(-0.6, 4.6, 1, -0.6); f.face(pe, 0.7, 0.8); f.kneel(pe, true, { sfx: false }); f.view([3.4, 1.7, 7.6], [1.2, 0.7, 3.2]); await c.wait(1.2);
    f.sfx('cloth', 0.6); await c.say([LE, 'Tay chị...'], [PE, 'Còn ba ngón. Vẫn nhồi pháo được, chậm hơn chút thôi.']); f.kneel(pe, false); f.face(pe, -0.4, 1);
    await c.say([PE, 'Hầm đá hết thuốc nổ, mùa này cả Xóm Đá Ong ngồi không. Có gặp họ thì đừng nói là quen tôi.'], [PE, 'Nhà cũng hết rồi. Tàu cậu có chỗ ngủ không?']);
  });
  S.add_axis('light_zeal', 1); join(c, 'petra');
}
export const leifTalk = (c) => c.say([LE, at('petra') !== IN ? 'Em không khóc đâu. Chú đừng nói với chị Petra là em khóc.' : g('powder', '') === 'BURNED' ? 'Chị ấy dặn em trông nhà. Em đang trông đây.' : 'Đêm qua ngoài biển có tiếng nổ. Em biết thuốc nhà mình nổ nghe thế nào.']);
export const skarnTalk = (c) => c.say([SK, 'Tránh ra, nói chuyện với bà chị kia kìa. Mười thùng.']);

// ------------------------------------------------------------ Bodin và ba cái hòm chưa có tên
export const bodinTalk = (c) => c.scene(async () => {
  const n = at('bodin'), P = spot(COFFIN);
  if (n === 1 && g('tags') !== 7) return c.say([BO, 'Thẻ gỗ, bằng bàn tay, có dây. Sóng đánh dạt dọc bãi này thôi.']);
  if (n === 0) {
    await c.play(P, async (f) => {
      const a = f.take('bodin'); f.kael(2, 2.9, -0.7, -0.6); f.face(a, 0, -1); f.view([3.2, 2, 7.2], [0.4, 0.8, 0.2]);
      for (let i = 0; i < 3; i++) { f.sfx('chop', 0.55, 1.2); f.puff(0.3, 0.6, 0.6, [0.6, 0.45, 0.28], 4, 0.4); await c.wait(0.5); } f.face(a, 0.8, 0.6);
      await c.say([BO, 'Nằm thử không? Không à. Ai cũng bảo không, rồi ai cũng vừa.'], ...(told() ? [[K, 'Halvard bảo tôi tìm ông.'], [BO, 'Lão bắt tôi đóng đinh nắp hầm giữa cơn bão. Dưới hầm còn chín người. Tàu nổi được là nhờ cái nắp kín. Từ hôm đó tôi chỉ đóng hòm.']] : [[K, 'Tôi cần một thợ vá tàu.'], [BO, 'Tôi hết vá tàu rồi. Có lần tôi vá kín quá, chín người dưới hầm không lên được. Ai chỉ cậu tới đây?'], [K, 'Không ai cả.']]));
      f.face(a, 0, -1); await f.pan([2, 1.9, 1.6], [0.7, 0.3, -2.1], 1.8); await c.wait(0.8);
      await c.say([BO, 'Đêm qua sóng đưa vào ba người. Hòm tôi có, tên thì không. Người đi biển đeo thẻ gỗ, chắc trôi dạt đâu đây. Chưa có tên thì tôi chưa đóng nắp, chưa đóng nắp thì tôi chưa đi đâu hết.']);
    });
    go('bodin', 1); s('tags', 0); c.save(); return tell(c, 'Tìm ba tấm thẻ tên trên bãi cát');
  }
  // n = 1 đủ ba thẻ, hoặc 2: Marit đã tới
  go('bodin', 2); let i;
  await c.play(P, async (f) => {
    const a = f.take('bodin'), m = f.take('marit'); f.kael(1.9, 3.2, 0.8, 0.1); f.face(a, 1, 0.4); m.x = f.o.x + 8; m.z = f.o.z + 6; f.view([3.4, 1.9, 8.2], [1.9, 0.9, 2.4]); await f.walk(m, 3.4, 3.6, 1.7); f.face(m, -1, -0.2);
    await c.say([MA, 'Bác Bodin, trong số đó có ai tên Anders không? Chồng tôi đi thuyền chài, mười một đêm chưa về.']);
    f.face(a, 0.7, 0.7); const t = f.prop('thẻ Anders', 2.9, 1, 4.4); t.rotation.x = 1.1; f.view([2.9, 1.3, 5.7], [2.9, 1, 4.4]); await c.wait(1.1); await c.anim(0.7, (u) => { t.rotation.x = 1.1 + u * Math.PI; }); f.sfx('woodSlam', 0.25, 1.6); await c.wait(1.2);
    f.view([3.4, 1.9, 8.2], [1.9, 0.9, 2.4]); await c.say([BO, 'Thẻ ở trong tay cậu. Cậu đọc cho chị ấy đi.'], [MA, 'Làng vẫn phát gạo cho nhà có người chưa về. Tôi đâu cần gạo. Tôi chỉ cần biết thôi.']);
    i = await c.ask('Có Anders. Mặt sau thẻ khắc dấu của cướp biển.', 'Không có ai tên Anders.');
    if (i === 0) {
      f.drop(t); await f.walk(m, 2.7, 3.4, 0.9); await c.wait(1.2); f.view([4, 1.5, 5.4], [2.4, 0.8, 2.2]); await c.say([MA, 'Hèn gì chuyến nào về anh ấy cũng có tiền.']);
      await f.walk(m, 2.9, -0.6, 0.8); f.face(m, -0.6, -1); f.kneel(m); f.view([4.6, 1.6, 2.6], [2.2, 0.5, -1.4]); await c.wait(1.8); f.kael(1.6, 3.2, -1, -0.5); f.view([3.4, 1.9, 7.6], [0.9, 0.9, 1.8]);
      await c.say([BO, 'Mai người ta gạch tên chị ấy khỏi sổ gạo. Vợ cướp biển thì không được phát.'], [K, 'Chị ấy hỏi.'], [BO, 'Ừ. Chị ấy hỏi. Tôi đóng nốt cái nắp này rồi đi với cậu.']);
    } else {
      f.drop(t); f.face(m, 0, 1); await c.wait(0.5); await c.say([MA, 'Vậy là còn.']); await f.walk(m, 4, 4.6, 1.3); f.prop('cọc đèn', 4.5, 0, 4.3); f.lamp(4.9, 1.5, 4.4, 1.6, 6, [1, 0.8, 0.45]); f.face(m, -1, 0.3); f.view([6, 1.7, 9], [4.1, 0.95, 4]); f.sfx('ember', 0.4); await c.wait(2);
      f.kael(1.6, 3.2, -1, -0.5); f.view([3.4, 1.9, 7.6], [0.9, 0.9, 1.8]); await c.say([BO, 'Cái hòm thứ ba tôi khắc chữ gì đây?'], [K, 'Một người đi biển.'], [BO, 'Tôi bỏ nghề để khỏi phải đóng nắp lên người còn thở. Chị ấy còn thở đấy, cậu ạ.'], [BO, 'Tôi sẽ đi. Đừng mong tôi làm nhanh.']);
    }
  });
  s('anders', i ? 'HIDDEN' : 'TOLD'); if (!i) S.add_axis('light_zeal', 1); join(c, 'bodin');
});
export async function pickTag(c, i) {
  s('tags', g('tags') | (1 << i)); c.sfx('clang', -16, 1.5); const n = [0, 1, 2].filter((k) => g('tags') >> k & 1).length;
  await c.say([K, [['Edda', 'đầu bếp. Chữ khắc còn mới.'], ['Corm', 'thủy thủ, mười sáu tuổi.'], ['Anders', '... Mặt sau có cái đầu lâu, khắc bằng mũi dao. Dấu của cướp biển.']][i].join(', ').replace(', ...', '.')]);
  if (n === 2) { const p = c.pos; c.sfx('hiss', -6, 0.6); for (const [dx, dz] of [[4, -2], [-4, 2.5], [2, 5]]) c.mob('thrall', p.x + dx, p.z + dz); c.h._toast('Có thứ gì từ dưới nước đang bò lên!'); }
  if (n === 3) tell(c, 'Đủ ba tấm thẻ. Mang về cho Bodin.');
}
export const maritTalk = (c) => c.say([MA, 'Bác Bodin bảo không có anh ấy. Mười hai đêm rồi. Đi xa thì về muộn, phải không?']);

// ------------------------------------------------------------ Inga và đống lửa dụ tàu
/** Con tàu buôn ngoài mũi đá: tới gần rồi mắc cạn, hay đi qua. */
function lureShip(c, f) {
  const m = shipModel('buon').make(); m.position.set(f.o.x - 62, -SEA, f.o.z - 40); m.scale.setScalar(0.9); c.ch.scene.add(m); f.props.push(m);
  const l = f.lamp(-62, 5, -40, 3, 20, [1, 0.78, 0.45]); return { m, l, put(x, z, ry, roll = 0, y = 0) { m.position.set(f.o.x + x, y - SEA, f.o.z + z); m.rotation.set(roll, ry, 0); l.pos.set(f.o.x + x, 5, f.o.z + z); } };
}
export const ingaTalk = (c) => c.scene(async () => {
  const P = spot(FIRE), h = c.h; let i;
  if (at('inga') === 0) {
    await c.play(P, async (f) => {
      const a = f.take('inga'), b = f.take('hask'); f.kael(0.4, 4.2, 0.7, -0.8); f.face(a, -1, -0.3); f.face(b, -1, -0.2); f.view([3.4, 2.1, 8.2], [1.6, 1, 1.2]); await c.wait(0.8);
      await c.say([IN_, 'Nói nhỏ thôi. Ngoài kia có tàu.'], [K, 'Tôi có thấy gì đâu.'], [IN_, 'Tối cậu sẽ thấy. Hai cột buồm, chở nặng, lái non tay.'],
        ...(told() ? [[K, 'Halvard bảo chị nhìn được xa.'], [IN_, 'Lão từng trói tôi trên đỉnh cột buồm hai ngày hai đêm, vì tôi bảo trước mũi có đá mà lão không tin. Có đá thật.']] : [[K, 'Tôi cần người đứng gác trên cột buồm.'], [IN_, 'Ít ai biết tôi từng làm việc đó. Ai sai cậu tới?'], [K, 'Tôi tự tìm.']]));
      f.face(a, 0, 1); await c.say([K, 'Lửa này để làm gì? Dưới kia toàn đá, có bến đâu.'], [IN_, 'Tàu thấy lửa thì tưởng là có.']); f.face(b, -1, 0.3); f.view([6.6, 1.7, 7], [4.4, 1, 2.4]);
      await c.say([HK, 'Mười một đứa nhỏ ở Xóm Lưới Gió ăn bột mì vớt dưới bãi này đấy. Lưới mấy năm nay kéo lên toàn cá thối.'], [HK, 'Tụi tôi nuôi cô ấy ăn, cô ấy trông lửa. Muốn mang cô ấy đi thì cậu tính sao với đống lửa này?']);
    });
    go('inga', 1); c.save();
  } else await c.say([IN_, 'Con tàu đó vẫn đang tới. Cậu tính sao?']);
  i = await c.ask('Dập lửa. Ngay bây giờ.', 'Cứ để nó cháy. Tôi chỉ cần chị.', 'Để tôi nghĩ thêm.');
  if (i === 2) return;
  if (i === 0) {
    await c.say([HK, 'Dập nó là dập nồi cơm của cả xóm! Bước qua tôi đã!']);
    if (!await c.duel('hask', { name: HK, hp: 190, dmg: 13, speed: 2.7 })) return;
    await c.black(() => h._set_clock(20.6 * 60));
    await c.play(P, async (f) => {
      const a = f.take('inga'), b = f.take('hask'); b.x = f.o.x + 4.4; b.z = f.o.z + 2.6; f.kneel(b, true, { sfx: false }); f.kael(0.2, 2.2, 0, -1); f.face(a, -1, 0); f.view([2.6, 2.4, 8], [1.4, 0.9, 0.8]); await c.wait(0.9);
      f.sfx('stone', 0.9); f.shake(0.06, 0.3); f.puff(0, 1.2, 0, [1.3, 0.7, 0.3], 22, 2); s('fire', 'OUT'); c.build(c.sign()); f.puff(0, 1.4, 0, [0.35, 0.34, 0.36], 20, 3); await c.wait(1.6);
      const q = lureShip(c, f); q.put(-44, -26, 0.5); f.view([4, 6.5, 13], [-26, 1, -20], { look: 'night' }); await c.anim(5, (u) => q.put(-44 - 8 * u, -26 - 16 * u, 0.5 + u * 0.55, Math.sin(u * 9) * 0.03));
      f.view([6.4, 1.6, 6.6], [4, 0.8, 2]); await c.say([HK, 'Mai cậu qua xóm, nói với tụi nhỏ là cậu tên gì.']); f.view([2.6, 1.9, 6], [1.8, 1, 1.2]); f.face(a, 0, 1);
      await c.say([IN_, 'Mười bốn người trên đó. Họ không biết đêm nay vừa có chuyện gì.'], [IN_, 'Tôi hết chỗ ăn cơm rồi. Tàu cậu ở đâu?']);
    });
    S.add_axis('light_zeal', 1); return join(c, 'inga');
  }
  await c.black(() => h._set_clock(20.6 * 60));
  await c.play(P, async (f) => {
    const a = f.take('inga'), b = f.take('hask'); f.kael(0.6, 3.8, -0.9, -0.5); f.face(a, -1, -0.4); f.face(b, -1, -0.4); f.view([4.6, 2.4, 9], [0.8, 1.1, 0.6], { look: 'night' }); await c.wait(1.2); await c.say([HK, 'Thêm củi.']); f.sfx('ember', 1); f.puff(0, 2, 0, [1.4, 0.8, 0.3], 16, 1.8); await c.wait(0.9);
    const q = lureShip(c, f); q.put(-52, -40, -0.7); f.view([4, 6.5, 13], [-26, 1, -20]); await c.anim(5.5, (u) => q.put(-52 + 24 * u, -40 + 19 * u, -0.7, Math.sin(u * 9) * 0.04));
    seaShot('hit', 1); f.sfx('treeFall', 1); f.shake(0.2, 0.6); await c.anim(3.2, (u) => q.put(-28 + 1.2 * Math.min(1, u * 5), -21 + Math.min(1, u * 5), -0.7, 0.75 * u * u, -2.2 * u * u)); q.l.e = 0; seaShot('splash', 0.8); await c.wait(1.8);
    f.view([3.2, 1.7, 5.4], [1.9, 1.1, 1.2]); await c.wait(1.1); await c.say([IN_, 'Mười bốn người. Tôi đếm từ lúc chiều.']); f.view([6.4, 1.7, 7], [4.2, 1, 2.2]); await c.say([HK, 'Cầm lấy, phần của cậu. Chúng tôi chia đều cả.']);
  });
  s('fire', 'LIT'); S.add_axis('light_zeal', -2); c.gold(80); join(c, 'inga');
});
export const haskTalk = (c) => c.say([HK, g('fire', '') === 'LIT' ? 'Hết cô Inga thì tôi trông lửa. Bột mì tuần này đủ ăn.' : 'Nhìn gì? Có đứa nào chết đói nhà cậu đâu mà cậu biết.']);
export const claim = (c) => c.say([KID, 'Chú dập lửa của bọn cháu à? Bác Hask đi vác đá thuê rồi. Em cháu vẫn ra đây ngồi, nó tưởng chỗ này còn ấm.']);

// ------------------------------------------------------------ Bốn người ở bãi xưởng
export const meeting = (c) => c.scene(async () => {
  const hide = !told(), names = HANDS.map((id) => `${id} ở bãi`); let i, rate = 0.08;
  await c.play(c.site('halvard'), async (f) => {
    const a = f.take('halvard'), [p, b, n] = names.map((id) => f.take(id)), line = [[p, 1.7, 1], [b, 2.7, 0.4], [n, 3.6, 1.1]];
    f.kael(-1.5, 1.3, 1, -0.3); line.forEach(([q, , z], k) => { q.x = f.o.x + 5.4 + k * 1.1; q.z = f.o.z + z; }); f.face(a, 0, 1); f.view([1.6, 2.3, 8], [1.1, 0.95, 0.5]);
    await Promise.all(line.map(([q, x, z]) => f.walk(q, x, z, 1.3))); for (const [q] of line) f.face(q, -1, -0.1); f.face(a, 1, 0.2); await c.wait(0.8);
    if (!hide) {
      await c.say([PE, 'Già đi rồi nhỉ.'], [HA, 'Cô thì không.']); const bk = f.prop('sổ tên', 0.05, 0.72, 0.36); bk.rotation.x = 0.5; f.sfx('paper', 0.6); f.view([1.2, 1.7, 3.6], [0.7, 0.95, 0.3]); await c.say([BO, 'Đọc to lên. Cho tôi nghe lại.'], [HA, 'Petra, mười tám tuổi, lôi đi ở cửa lò bánh. Bodin, hai mươi sáu, lôi đi giữa đám cưới. Inga, mười bốn.']);
      f.view([3.9, 1.5, 4.3], [3.6, 1, 1.1]); await c.wait(1.1); await c.say([IN_, 'Mười ba.']); await c.wait(0.8); f.view([1.6, 2.3, 8], [1.1, 0.95, 0.5]);
      await c.say([PE, 'Chúng tôi lên tàu của Kael, không lên tàu của lão. Lão mà bước lên thì công của ba người tính gấp rưỡi. Tiền phải nhìn mặt lão.']);
      i = await c.ask('Ông ấy lên. Phần thêm tôi trả.', 'Halvard, ông ở lại trên bờ.');
      if (i === 0) { rate = 0.12; s('hal', 'ABOARD'); s('on/halvard', true); f.nod(a); await c.say([HA, 'Tôi không lấy công. Cho tôi giữ dây buồm là được.']); } else {
        s('hal', 'SHORE'); await c.wait(0.8); await c.say([HA, 'Ừ. Phải rồi.']); f.drop(bk); await f.walk(a, -0.9, 0.7, 1); f.face(a, -1, 0.6); await c.say([HA, 'Để tôi chỉ cậu buộc nút này đã. Không ai chỉ thì đứt dây chết người đấy.']);
      }
      return;
    }
    await c.say([IN_, 'Người kia là Halvard.']); f.view([3.6, 1.6, 4], [1.8, 1, 0.6]); await f.walk(p, 1.2, 0.8, 2.6); await c.say([PE, 'Cậu biết từ trước à?'], [K, 'Biết.'], [PE, 'Bảy năm tôi nằm nghĩ gặp lại thì làm gì. Tránh ra.']); c.sfx('clang', -12, 1.8);
    f.view([1.6, 2.1, 6], [0.4, 0.95, 0.5]); f.face(a, 0.6, 0.6); await c.wait(0.7);
    i = await c.ask('Không ai được động tới ông ấy trên bãi này.', 'Tôi không cản.');
    if (i === 0) return;
    f.turn(-1, 0.5); await f.pan([-1.6, 1.5, 4], [-1.7, 1, 1.2], 1.2); await c.wait(0.5);
    await f.dark(async () => { f.sfx('slap', 0.8, 0.7); await c.wait(0.7); f.sfx('thud', 0.9, 0.8); await c.wait(0.9); a.hidden = true; f.prop('mũ Halvard', 0.15, 0.02, 0.5); p.x = f.o.x + 1.5; p.z = f.o.z + 0.4; f.face(p, 0.2, 1); f.face(b, 1, 0.2); f.face(n, 1, -0.2); f.view([2.4, 1.6, 4.4], [0.9, 0.7, 0.5]); });
    await c.wait(1.4); await c.say([PE, 'Lão không giơ tay lên đỡ.']); await c.wait(0.8); s('hal', 'GONE'); S.add_axis('light_zeal', -2);
  });
  if (hide && i === 0) {
    if (!await c.duel('petra ở bãi', { name: PE, hp: 230, dmg: 15, speed: 3 })) return;
    await c.play(c.site('halvard'), async (f) => {
      const a = f.take('halvard'), [p, b] = names.map((id) => f.take(id)); p.x = f.o.x + 1.6; p.z = f.o.z + 1; f.kael(0.8, 0.9, 1, 0); f.face(p, -1, 0); f.kneel(p, true, { sfx: false }); f.face(a, 1, 0.2); f.view([1.8, 1.9, 6], [1.4, 0.9, 0.6]); await c.wait(0.9);
      await c.say([PE, 'Cậu che cho lão. Được. Vậy cậu tự nhồi pháo lấy.']); f.kneel(p, false); await f.walk(p, 9, 3.4, 1.8); f.face(b, -1, 0); f.view([3.6, 1.7, 4.6], [2.4, 1, 0.8]);
      await c.say([BO, 'Tôi với Inga ở lại. Công tính gấp rưỡi. Công phải nghe cậu nói dối.']); f.face(a, -0.4, 1); f.view([0.8, 1.6, 3.6], [0, 1, 0.2]); await c.say([HA, 'Lẽ ra tôi phải tự đi mà nói với họ.']);
    });
    s('on/petra', false); s('on/halvard', true); s('hal', 'ABOARD'); rate = 0.12;
  }
  s('rate', rate); s('stage', STEP.SAIL); c.save(); tell(c);
});

/** Câu nói khi đứng ở bãi. Không có c thì chỉ là câu buột miệng. */
export function sayHand(id, c) {
  const done = g('stage') >= STEP.DONE, line = {
    petra: g('powder', '') === 'BURNED' ? 'Tay này nắm không chặt nữa. May là pháo không cần nắm.' : 'Pháo của bọn ngoài kia nổ giòn lắm. Thuốc tôi trộn mà.',
    bodin: g('anders', '') === 'HIDDEN' ? 'Tôi đi ngang bãi cát hồi tối. Đèn vẫn sáng.' : 'Chị Marit đi vá lưới thuê rồi. Không ngẩng mặt nhìn ai.',
    inga: g('fire', '') === 'LIT' ? 'Đêm nào tôi cũng đếm lại. Mười bốn.' : done ? 'Từ đây nhìn không thấy mũi đá. Vậy mà tôi vẫn cứ nhìn.' : 'Trời trong. Nhìn được tới tận Khơi Tây.',
  }[id];
  return c ? c.say([{ petra: PE, bodin: BO, inga: IN_ }[id], line]) : [line];
}

// ------------------------------------------------------------ Về bến sau chuyến đầu
export const home = (c) => c.scene(async () => {
  const hal = g('hal', ''), on = HANDS.filter(aboard);
  await c.black(() => c.h._set_clock(19.4 * 60));
  await c.play(c.site('halvard'), async (f) => {
    f.prop('lửa trại', 1.4, 0, 1.6); f.lamp(1.4, 0.9, 1.9, 2.6, 10, [1, 0.62, 0.3]); f.kael(-0.6, 2.2, 1, -0.2);
    const seat = { petra: [2.9, 1.3, -1, 0.1], bodin: [2.2, 0.3, -0.4, 1], inga: [0.7, 0.2, 0.4, 1] }, m = Object.fromEntries(on.map((id) => { const a = f.take(`${id} ở bãi`), [x, z, dx, dz] = seat[id]; a.x = f.o.x + x; a.z = f.o.z + z; f.face(a, dx, dz); return [id, a]; }));
    f.view([2.6, 2.2, 7.4], [1.2, 0.8, 0.9], { look: 'camp' }); f.sfx('ember', 0.7); await c.wait(1.4);
    const burn = async () => { const t = f.prop('tờ tên', 1.9, 0.9, 1.5); f.sfx('paper', 0.5); await f.throwObj(t, [2.2, 0.95, 1.5], [1.4, 0.35, 1.6], 0.4, 0.6, 2); f.drop(t); f.puff(1.4, 0.6, 1.6, [1.4, 0.8, 0.3], 8, 0.7); f.sfx('ember', 0.9); await c.wait(1); };
    if (hal === 'GONE') {
      const b = f.prop('sổ tên', 0.1, 0.02, 1.7, 0.4); f.view([1, 1.3, 3], [0.2, 0.2, 1.6]); await c.wait(1.6); await c.say([K, 'Trang cuối có sáu mươi hai dòng. Halvard. Tự nguyện.'], [IN_, 'Mực còn mới. Lão ghi hôm cậu tới gặp lão đấy.']);
      f.drop(b); f.view([2.6, 2.2, 7.4], [1.2, 0.8, 0.9]); await c.wait(1); f.face(m.petra, 1, 0.3); await c.wait(1.4); await c.say([PE, 'Đốt đi. Cả cuốn.']); await burn(); await c.wait(1);
    } else {
      const a = f.take('halvard'); a.x = f.o.x - 0.1; a.z = f.o.z + 0.9; f.face(a, 1, 0.4); const b = f.prop('sổ tên', -0.08, 0.72, 1.2); b.rotation.x = 0.5; await c.wait(0.6);
      for (const id of on) { f.sfx('paper', 0.8, 1.1); await c.wait(0.45); }
      await c.say([HA, on.length > 2 ? 'Ba tờ. Của ai người nấy giữ. Muốn đốt cũng được.' : 'Hai tờ. Của ai người nấy giữ. Tờ của Petra tôi để dưới cửa nhà cô ấy.']); if (m.petra) { f.face(m.petra, -1, 0.3); await burn(); } else await c.wait(0.8);
      await c.say([BO, 'Tôi giữ. Vợ tôi chưa thấy cái ngày cưới ghi trên giấy bao giờ.'], [IN_, told() ? 'Sửa lại thành mười ba cho tôi đã.' : 'Ghi sai tuổi. Lúc đó tôi mười ba.']);
      if (hal === 'SHORE') { await c.say([HA, 'Còn năm mươi tám người. Tôi đi tìm họ đây.'], [K, 'Đi bộ à?'], [HA, 'Tàu của người ta, phải có ai mời thì mới lên được chứ.']); f.drop(b); await f.walk(a, -4.6, 3.4, 1.1); await c.wait(0.8); } else await c.say([HA, 'Còn năm mươi tám người. Ghé bến nào cậu cho tôi xuống một lúc nhé.']);
    }
  });
  s('stage', STEP.DONE); S.add_codex('RELIC_PRESS_LEDGER'); c.gold(200); c.save(); c.h._toast(`Hoàn thành: ${CREW}`);
});
