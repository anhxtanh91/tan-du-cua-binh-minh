// Phần truyện sau khi xưởng tàu mở: ai đang cầm lái Hắc Kình. Lời thoại từng cảnh, đồ phải nhặt và người đứng quanh xưởng; harbour.js gọi vào đây.
// Các bước (TALE) và lời nhật ký ở quest.js. Khoá lưu, dưới sea/: tale (bước), told (Kael chịu nói với bà Mộc Miên), heard12 (bà đã nghe), end ('nhà' hoặc 'biển').
import { $add } from '../ch1/gd.js';
import { SaveManager } from '../ch1/saveManager.js';
import { duel } from '../ch1/duel.js';
import { Actor, dist } from '../map/actor.js';
import { STEP, TALE, g, s, seaQuest } from './quest.js';

export const TORVIN = 'Ông cụ Torvin', MIEN = 'Bà cụ Mộc Miên';
const K = 'Kael', ROWAN = 'Rowan', LEDGER = 'Sổ Nợ Của Răng Vàng', HELM = 'Thuyền trưởng Hắc Kình', FISHER = 'Dân chài', LOOK = 60;
/** Toạ độ riêng của làng. */
const SPOT = { note: [-7, 59.4], bell: [-46, 28.2], frame: [5, 59.6], rowan: [3.4, 58.8], mien: [1.2, 56.9], kael: [1, 59.8], men: [[-9.6, 60.4], [11, 59.4]] };
const DIGGERS = [['cướp', -2, 1.6], ['rìu', 1.6, 2.4], ['cướp', 3, -0.6]];

export class Tale {
  constructor(yard) {
    this.y = yard; this.h = yard.h; this.bark = 5;
    const mk = (sheet, name, tint) => new Actor(this.h, { sheet, x: 0, z: 0, name, tint });
    this.rowan = mk('ranger', ROWAN, [0.84, 0.8, 0.98]); this.men = [mk('porter', FISHER), mk('farmer', FISHER)];
  }
  /** Bước truyện, -1 khi xưởng chưa mở. */
  get at() { return this.y.stage >= STEP.OPEN ? g('tale') : -1; }
  get home() { return this.at === TALE.DONE && g('end', '') === 'nhà'; }
  say(...l) { return this.h._say(l); }
  ask(...l) { return this.h._side._choose(l); }
  to(n) { s('tale', n); const q = seaQuest(); if (n < TALE.DONE) this.h._toast(q.text); }
  /** Chạy một cảnh, bấm F liên tiếp không chạy chồng lên nhau. */
  async scene(f) { if (this.live) return; this.live = true; this.h._cinematic_lock = true; try { await f(); } finally { this.live = false; this.h._cinematic_lock = false; this.h._sync_hud(); } }

  // ------------------------------------------------------------ cảnh vật quanh xưởng
  /** Gọi khi dựng lại xưởng. set(món, x, z, y, góc), piece: các món dựng sẵn của harbour.js. */
  build(set, piece) {
    const { y, at } = this, put = (m, p, of, text, act, when) => { const q = y.site(...p, of); set(m, ...p, 0, 0.3, of); y.things.push({ m, ...q, y: 0, text, act, when }); };
    if (at === TALE.NOTE) put(piece.túi(), SPOT.note, 'xưởng', 'Nhặt túi da của Móc Sắt', () => this.note());
    if (at === TALE.BELL) put(piece.ụ(), SPOT.bell, 'trại', 'Đào chỗ cát mới lún', () => this.dig(), () => g('dug', false));
    if (at === TALE.DONE) { put(piece.chuông(), SPOT.frame, 'xưởng', 'Rung chuông Sao Mai', () => this.h._play_sfx('clang', -5, 0.55)); y.things.at(-1).quiet = true; y.block(...SPOT.frame, 1.7, 0.4, 2); }
    const place = (a, p) => { const q = y.site(...p); Object.assign(a, q); a.look({ x: q.x, z: q.z + 1 }); };
    place(this.rowan, SPOT.rowan); this.men.forEach((a, i) => place(a, SPOT.men[i]));
    if (at === TALE.DONE) place(y.mien, SPOT.mien);
  }
  update(dt, pos, offer, busy) {
    const { y } = this, on = this.at === TALE.DONE, list = [[this.rowan, this.home, () => this.talkRowan()], ...this.men.map((a, i) => [a, on, () => this.talkMan(i)])];
    for (const [a, here, act] of list) { const d = dist(a, pos), see = here && d < LOOK; if (see && d < 3) a.look(pos); a.draw(dt, see); if (see) offer(a, 'Nói chuyện', act, a); }
    if (!on || busy || this.live || !dt || (this.bark -= dt) > 0) return;
    this.bark = 7 + Math.random() * 6;
    const l = list.filter(([a, here]) => here && dist(a, pos) < 13 && dist(a, pos) > 2.4).map(([a]) => a), a = l[Math.floor(Math.random() * l.length)];
    if (a) y.ch.realm.say(a, a === this.rowan ? 'Thêm một chiếc nữa. Còn mười sáu nhà.' : (this.home ? ['Thuyền anh tôi cháy trong tay hắn đấy.', 'Gỗ hắn bào, tôi vẫn chưa dám ngồi lên.'] : ['Đêm qua nhà bà Miên tắt đèn. Lần đầu tiên tôi thấy.', 'Bốn mươi người về, làng lại thiếu bát ăn.'])[this.men.indexOf(a)], 4.2);
  }
  hide() { for (const a of [this.rowan, ...this.men]) a.draw(0, false); }
  free() { for (const a of [this.rowan, ...this.men]) a.free(); }
  /** Ai đang chờ Kael ở bước này. */
  caller() { const { at, y } = this; return [TALE.ASK, TALE.DEBT, TALE.HOME].includes(at) ? y.old : at === TALE.SAIL || (at === TALE.GOLD && g('told', false) && !g('heard12', false)) ? y.mien : null; }
  /** Trùm biển mà truyện đang cần thì luôn có mặt ở hang, không phải đợi nó trở lại. */
  wants(id) { return (id === 'rangvang' && this.at === TALE.GOLD) || (id === 'hackinh' && this.at === TALE.HUNT); }

  // ------------------------------------------------------------ trên bờ
  note() {
    return this.scene(async () => {
      await this.say(['Mảnh giấy dầu', 'Gỗ sồi có dấu sao, đủ ba bó. Buồm trắng, không lấy buồm đen. Khẩu pháo đồng của Sao Mai. Không ai được đụng tới ông già và bà ấy. R.'], [K, 'Cướp biển mà ghi như thợ đi mua đồ. Kẻ này đang sửa lại một con tàu.'], [K, 'Hắn quen Torvin. Torvin chắc cũng biết hắn là ai.']);
      this.to(TALE.ASK);
    });
  }
  /** Nói với Torvin. Trả về false nếu ở bước này ông không có chuyện gì, để mở bảng xưởng. */
  torvin() {
    const { at } = this;
    if (at === TALE.ASK) return this.confess();
    if (at === TALE.DEBT) return this.ledger();
    if (at === TALE.HOME) return this.finale();
    return false;
  }
  confess() {
    return this.scene(async () => {
      await this.say([TORVIN, 'Tờ này ở đâu ra?'], [K, 'Trong túi của Móc Sắt. Ông nhận ra nét chữ.'], [TORVIN, 'Ta dạy nó viết mà. Rowan, con trai ta.'], [TORVIN, 'Sao Mai là con tàu đẹp nhất ta từng đóng. Rowan cầm lái, bốn mươi thủy thủ, đi hộ tống tàu buôn cho Cảng Aethelport. Hai năm ròng Hội Đồng không trả một đồng lương.'], [TORVIN, 'Rồi một đêm nó quay về đây. Buồm đen, trong mắt có ánh tím. Nó xin ta sửa tàu. Ta bảo con trai ta chết rồi, và đóng cửa lại.'], [TORVIN, 'Sáng ra ta nói với bà Mộc Miên là tàu chìm trong bão. Con tàu đó bây giờ người ta gọi là Hắc Kình.'], [K, 'Mười hai năm. Ông nhìn bà ấy thắp đèn cho một người còn sống.']);
      const told = await this.ask('Bà Mộc Miên phải được biết.', 'Tôi sẽ không nói với bà ấy. Đó là việc của ông.') === 0;
      if (told) {
        await this.say([TORVIN, 'Không! Mười hai năm rồi bà ấy mới ngủ yên được. Cậu bước qua cầu ván đó thì bước qua ta trước!']);
        if (!await duel(this.h, this.y.old, { name: TORVIN, hp: 115, dmg: 11, speed: 2.4, toast: 'Ông Torvin vớ lấy cái búa đóng tàu, lao vào Kael!' })) return;
      }
      s('told', told);
      await this.say([TORVIN, told ? 'Thôi... cậu nói giúp ta. Cái cầu ván đó ta đi không nổi.' : 'Cảm ơn cậu. Ta biết mình không đáng được vậy.'], [TORVIN, 'Hắc Kình chìm bao nhiêu lần rồi lại nổi lên. Có thứ gì giữ con tàu, giữ luôn người cầm lái. Kẻ biết rõ là Răng Vàng, hắn giữ sổ cho cả bọn. Tàu hắn neo ở Khơi Đông.'], ...(g('ship', '') ? [] : [[TORVIN, 'Muốn ra tới đó thì cậu cần một con tàu đã. Lại xưởng mà chọn.']]));
      this.to(TALE.GOLD);
    });
  }
  /** Nói với bà Mộc Miên. Trả về false nếu bà chỉ nói chuyện thường. */
  mien() {
    const { at } = this;
    if (at === TALE.GOLD && g('told', false) && !g('heard12', false)) return this.scene(async () => {
      await this.say([K, 'Rowan chưa chết. Hắc Kình chính là Sao Mai, và anh ta đang cầm lái nó.'], [MIEN, 'Mỗi lần bọn chúng vào cướp, nhà nào cũng mất đồ. Riêng nhà ta chưa mất một cây kim. Ta đã thấy lạ, mà ta không dám hỏi ai.'], [MIEN, 'Vậy mà lão ấy để ta thắp đèn suốt mười hai năm.'], [MIEN, 'Đằng sau nhà còn hai cây cột buồm để dành cho nó. Cậu lấy về lắp vào tàu mình, rồi ra ngoài đó tìm nó cho ta.']);
      s('heard12', true); s('part/mast', g('part/mast') + 2); this.h._toast('Nhận: 2 Gỗ cột buồm');
    });
    if (at === TALE.SAIL) return this.scene(async () => {
      const { y, h } = this, knew = g('heard12', false); s('told', knew);      // hứa nói mà chưa nói thì cũng như giấu
      if (knew) await this.say([MIEN, 'Chuông của Sao Mai. Ngày hạ thủy chính tay ta rung nó.']);
      else await this.say([MIEN, 'Chuông của Sao Mai. Tàu chìm trong bão thì cái chuông phải nằm dưới đáy biển chứ?'], [K, 'Ông Torvin chôn nó ngoài bãi cát. Rowan còn sống. Anh ta đang lái Hắc Kình.'], [MIEN, 'Cậu biết từ bao giờ?'], [K, 'Từ lúc xưởng mở cửa.'], [MIEN, 'Vậy là có tới hai người đứng nhìn ta thắp đèn.']);
      s('heard12', true);
      await this.say([MIEN, 'Ngồi đó đợi ta. Ta may cho cậu một lá cờ sao. Nó nhìn thấy thì biết là tàu nhà.']);
      await y.black(() => h._set_clock(h._minutes + 120)); h._cinematic_lock = true;
      await this.say([MIEN, 'Xong rồi. Treo cờ lên cột, treo chuông ở mũi. Gặp nó thì bảo là mẹ vẫn để đèn.']);
      this.to(TALE.HUNT);
    });
    if (at < TALE.GOLD) return false;
    return this.say([MIEN, at === TALE.DONE ? (this.home ? 'Nó ăn hai bát cơm rồi lại ra ngồi bào gỗ. Thôi, ăn được là tốt.' : 'Đêm qua ta tắt đèn đi ngủ. Lão Torvin sang ngồi tới khuya, chẳng nói gì.') : at === TALE.HOME ? 'Ra xưởng đi, ta theo sau. Có gì thì nói trước mặt cả hai.' : at === TALE.HUNT ? 'Biển Sương Đông xa lắm. Nhớ treo cờ sao lên.' : g('heard12', false) ? 'Đi đi. Ta đợi được mười hai năm rồi.' : 'Tối nào ta cũng thắp đèn ở chân cầu ván. Quen tay rồi, không thắp thì khó ngủ.']).then(() => true);
  }
  ledger() {
    return this.scene(async () => {
      await this.say([TORVIN, 'Cậu đọc đi. Mắt ta kém rồi.'], [LEDGER, 'Tàu Sao Mai, bốn mươi thủy thủ, bị quỵt lương hai năm. Chủ nợ trả thay bằng vàng cổ. Mỗi người nhận lại một mảnh tinh thể dưới da.'], [LEDGER, 'Thuyền trưởng Rowan xin gánh cả bốn mươi mảnh. Chủ nợ đồng ý. Từ nay người và tàu là một. Tàu còn nổi thì người còn phải lái.'], [K, 'Anh ta nhận thay cho cả tàu.'], [TORVIN, 'Vậy mà đêm đó ta không hỏi nó lấy một câu.'], [K, 'Vàng này đúc từ năm trăm năm trước. Cuối trang có con dấu đen của chủ nợ, không đề tên.'], [TORVIN, 'Kẻ đó để sau. Gỗ có dấu sao, buồm trắng, khẩu pháo cũ... Nó đang dựng lại Sao Mai. Thằng bé muốn về nhà.'], [TORVIN, 'Đêm đó nó tháo cái chuông tàu, đặt lại trên bậc cửa. Ta đem chôn ở bãi cát phía tây bắc. Thủy thủ mê tới đâu, nghe chuông tàu mình cũng phải ngoái đầu lại. Cậu đào nó lên đi.']);
      SaveManager.add_codex('RELIC_CORSAIR_LEDGER'); s('dug', false); this.to(TALE.BELL);
    });
  }
  /** Bọn tàn quân Răng Vàng cũng đang bới tìm cái chuông. */
  guard(dt, pos, camp) {
    const { y } = this; if (this.at !== TALE.BELL) return false;
    const d = dist(camp, pos), left = y.foes.length && !y.alive;
    if (!y.foes.length && !g('dug', false) && d < 40 && dt) for (const [k, x, z] of DIGGERS) y.foe(k, SPOT.bell[0] + x, SPOT.bell[1] + z, 8, 'trại');
    if (left && !g('dug', false)) { s('dug', true); this.h._toast('Bọn chúng đang bới dở một chỗ cát lún.'); }
    if (y.foes.length && d > 62) y.clear();
    return true;
  }
  dig() {
    return this.scene(async () => {
      this.h._play_sfx('clang', -8, 0.5);
      await this.say([K, 'Chuông đồng, khắc một ngôi sao. Quả lắc được quấn vải buồm. Ông ấy sợ nó kêu.'], [K, 'Mang tới cho bà Mộc Miên. Lá cờ của Sao Mai ngày trước là do bà ấy may.']);
      SaveManager.give_item('item_sao_mai_bell'); this.to(TALE.SAIL);
    });
  }

  // ------------------------------------------------------------ ngoài khơi
  /** Thứ nằm trong rương của trùm id, ngoài vàng và linh kiện: hàm chạy khi Kael mở rương. */
  relic(id) {
    if (id !== 'rangvang' || this.at !== TALE.GOLD) return null;
    return (hud) => { if (this.at !== TALE.GOLD) return; SaveManager.give_item('item_debt_ledger'); s('tale', TALE.DEBT); hud.big('Sổ nợ của Răng Vàng', 'Mang về cho Torvin xem.', 5); };
  }
  /** Hắc Kình thấy lá cờ sao. */
  hail() { this.h._play_sfx('clang', -4, 0.55); return this.say([HELM, 'Ngôi sao đó... Ai may cho ngươi?'], [K, 'Mẹ anh.'], [HELM, 'Quay mũi đi! Ta không giữ nổi con tàu này lâu đâu. Quay đi!']); }
  /** Hắc Kình hết đường đánh. Trả về 'nhà' hoặc 'biển'. */
  async parley() {
    await this.say([HELM, 'Dừng pháo... Trên này còn bốn mươi người. Họ chỉ đi theo ta thôi.'], [K, 'Tôi đọc sổ rồi, Rowan. Anh đã gánh hết phần của họ.'], [ROWAN, 'Ta định vá xong con tàu rồi đưa họ về. Lần nào gần xong, thứ này lại bắt ta quay mũi đi cướp.'], [ROWAN, 'Ngươi bắn chìm thì mai nó lại nổi lên, chừng nào còn người cầm lái.']);
    const home = await this.ask('Buông bánh lái ra, Rowan. Mẹ anh vẫn để đèn.', 'Cho họ xuống xuồng đi. Phần còn lại để tôi.') === 0;
    if (home) {
      await this.say([ROWAN, 'Buông ra thì bốn mươi mảnh này xé ta mất.'], [K, 'Đưa tay đây. Tay trái tôi cũng mang một mảnh. Nó chịu được thêm.'], [ROWAN, 'Ngươi... Mọi người xuống xuồng! Chúng ta về nhà!']);
      SaveManager.add_rot(6);
    } else await this.say([ROWAN, 'Ừ. Vậy cũng được. Xuống xuồng hết đi, đừng ngoái lại.'], [ROWAN, 'Nói với cha ta, sống tàu Sao Mai chưa nứt một chỗ nào. Ông đóng tốt lắm.']);
    s('end', home ? 'nhà' : 'biển'); s('tale', TALE.HOME);
    return home ? 'nhà' : 'biển';
  }

  // ------------------------------------------------------------ về tới xưởng
  finale() {
    return this.scene(async () => {
      const { y, h, rowan } = this, home = g('end', '') === 'nhà', told = g('told', false);
      await y.black(() => { s('tale', TALE.DONE); y.build(); const q = y.site(...SPOT.kael), p = h._player.position; p.x = q.x; p.y = 0; p.z = q.z; h._cam_target = h._compute_cam_desired(); h._cam.position = $add(h._cam_target, h._cam_offset); }); h._cinematic_lock = true;
      if (home) {
        rowan.look(y.mien); y.mien.look(rowan); y.old.look(rowan);
        await this.say([MIEN, 'Con gầy quá.'], [ROWAN, 'Mẹ.'], [MIEN, 'Về ăn cơm đã. Chuyện gì cũng để sau.'], [TORVIN, 'Đêm đó ta đã đóng cửa.'], [ROWAN, 'Con biết. Con đứng ngoài tới sáng mới đi.'], [FISHER, 'Hắn đốt thuyền của anh tôi! Giờ các người dọn cơm cho hắn à?'], [ROWAN, 'Anh ấy nói đúng. Từ mai tôi đóng trả, mỗi nhà một chiếc, bao giờ đủ thì thôi.'], [MIEN, told ? 'Ông Torvin, ông cũng về ăn luôn đi. Còn đứng đó.' : 'Còn ông, tôi chưa tính chuyện với ông đâu. Cả cậu nữa, Kael.']);
      } else await this.say([K, 'Bốn mươi người về đủ. Rowan ở lại với con tàu.'], [TORVIN, 'Nó... có nói gì không?'], [K, 'Sống tàu Sao Mai chưa nứt một chỗ nào. Anh ấy bảo ông đóng tốt lắm.'], [MIEN, 'Thắp đèn thêm đêm nay nữa thôi. Rồi ta tắt.'], [MIEN, told ? 'Ông Torvin, vào đây ngồi. Ngoài đó gió.' : 'Hai người giấu ta. Chuyện đó ta chưa quên. Nhưng cảm ơn cậu đã ở đó với nó.']);
      await this.say([home ? ROWAN : TORVIN, home ? 'Con dấu đen trong sổ, tôi chỉ thấy một lần. Tàu chở vàng của chủ nợ đi ra từ phía sau Dãy Shadow.' : 'Có thủy thủ kể, tàu chở vàng của chủ nợ đi ra từ phía sau Dãy Shadow.'], [TORVIN, 'Nợ chưa xoá thì Hắc Kình còn nổi lên, với kẻ khác cầm lái. Cậu ra khơi nhớ để mắt.'], [TORVIN, 'Chuông thì ta treo ở đây. Lần này không chôn nữa.']);
      y.give(500); s('part/scale', g('part/scale') + 1); s('part/void', g('part/void') + 1); SaveManager.add_axis('light_zeal', 2); SaveManager.take_item('item_sao_mai_bell');
      h._toast('Nhận: Vảy giáp Hắc Kình, Vải buồm Hư Không'); h._toast('Hoàn thành: Cờ Đen Ngoài Khơi');
    });
  }
  talkRowan() { this.rowan.look(this.h._player.position); return this.say(...[[[ROWAN, 'Chiếc đầu tiên xong phần sườn rồi. Nhà họ chưa nói gì với tôi. Nhưng sáng nay có ai để sẵn một rổ cá ở đây.']], [[ROWAN, 'Ban đêm tay tôi vẫn tự xoay, như còn cầm bánh lái. Tay anh thế nào rồi?'], [K, 'Vẫn cầm được kiếm.']]][this.turn = ((this.turn ?? 1) + 1) % 2]); }
  talkMan(i) { this.men[i].look(this.h._player.position); return this.say([FISHER, (this.home ? ['Anh tôi mất thuyền, phải đi khuân vác ở nơi khác. Đóng trả một chiếc thuyền thì trả được mấy năm đó không?', 'Tôi ở trên Sao Mai mười hai năm. Hắn chưa để ai trong bọn tôi phải chịu thay.'] : ['Con bà Miên là thuyền trưởng Hắc Kình, giờ cả làng mới biết. Không ai dám hỏi bà ấy.', 'Tôi ngồi chiếc xuồng cuối cùng. Rowan vẫn đứng ở bánh lái, thẳng lưng lắm.'])[i]]); }
}
