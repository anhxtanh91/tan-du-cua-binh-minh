// Chương 4, phần cuối (docs/chapter4/05.Chuong-4.md cảnh 10 tới 12): cây cọc, trận Kẻ Ăn Tên (eater.js), buổi sáng ở quảng trường, dấu trấn, và đêm quái vào Xóm Nam.
import { Color } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { dist } from '../map/actor.js';
import { chose as chose3 } from '../ch3/quest.js';
import { AT, KEY, SEAL, TRACES, choose, chose, g, old, pulled, s, stage } from './quest.js';
import { raided } from './chains/index.js';
import { AM, GA, HA, HI, K, NE, SE, TINT, book, cut, open, page } from './town.js';

const HALL = 'dl_hall', PIT = 'dl_vault', INN = 'dl_inn', { sin, cos } = Math;
export const END_CAST = [], END_THINGS = [
  { id: 'cọc', zone: PIT, at: [0, -2.7], when: () => stage() === AT.hầm && !chose('stake'), r: 3, tip: 1.6, text: 'Lại gần cây cọc', act: (c) => vault(c) },
  { id: 'lên hầm', zone: PIT, at: [0, 4.8], when: () => stage() !== AT.hầm || !chose('stake'), r: 1.4, goal: false, text: 'Leo lên', act: (c) => c.enter(HALL) },
];
const tags = (c) => c.rooms[PIT].group.children[0].userData.tags;

// ------------------------------------------------------------ Cảnh 10. Cây cọc
async function vault(c) {
  if (c.live) return;
  await c.scene(async () => {
    const told = chose('adela') === 'TOLD';
    if (!chose('stake')) {
      let i = 0;
      await c.play(PIT, async (f) => {
        f.kael(0.2, 1.9, 0, -1); const se = f.extra('seraphina', 1.3, 2.4, { dir: [-0.2, -1] }), ha = told ? f.extra('halric', -1.5, 2.3, { dir: [0.4, -1] }) : null; f.lamp(0, 1.2, 1.4, 1.2, 6);
        f.shot([0, 1.3, -2.6], { zoom: 0.84, look: 'night', instant: true }); await f.focus([0, 1.6, -3.5], 2.4, 0.62); c.sfx('hiss', -14, 0.4); await f.focus([0, 1.4, -3.4], 2.0, 0.48);      // chữ nọ đè chữ kia
        if (old.arm) { c.h._shake(0.12, 0.8); c.sfx('clang', -8, 0.4); await f.focus([0.2, 1.05, 1.6], 0.8, 0.66); f.puff(0.2, 1, 1.9, [0.5, 0.2, 0.9], 12, 1.2); await c.wait(1); }      // cọc đen nhận ra cánh tay
        if (ha) { f.lamp(-0.2, 1.8, 1.2, 1.4, 5); await f.focus([-0.9, 1.0, 0.8], 0.9, 0.74); await f.walk(ha, -0.9, 0.4, 0.8); f.face(ha, 0.6, -1); await c.say([HA, 'Adela.']); c.sfx('clang', -10, 0.5); c.h._shake(0.08, 0.5); await c.wait(0.8); }
        await (async () => { await f.kaelWalk(0.1, -1.7, 1.8); f.turn(0, -1); const ct = f.prop('khế ước', 0.1, 0.12, -2.4); await f.focus([0.25, 0.4, -2.2], 1.2, 0.42); await c.wait(2.4); const tg = f.prop('thẻ KAEL', 0.62, 0.14, -2.12); c.sfx('clang', -16, 1.9); await f.focus([0.35, 0.3, -2.13], 1.2, 0.34); await c.wait(2.2); void ct; void tg; })();      // hai chữ KAEL, giống nhau tới từng vết xước
        f.face(se, -0.3, -1); f.turn(0.25, 1); await f.focus([0.5, 1.05, -0.3], 0.9, 0.78); await c.wait(0.5); await c.say([SE, 'Kael... chữ này là của ngươi?'], [K, 'Tay này. Không phải ta. Ta không biết.']); f.turn(0, -1); await f.focus([0, 1.2, -2.8], 0.9, 0.74);
        i = await c.ask('Nhổ nó lên.', 'Muốn tên thì ăn tên ta đây.');
      });
      choose('stake', i ? 'FED' : 'PULLED'); c.save(); await (i ? feed(c) : pull(c));
    }
    if (!await fight(c)) return;
    await fall(c); S.take_item(KEY); S.add_codex('RELIC_STAKE_CONTRACT'); c.done(AT.dấuTrấn); page(c); await (pulled() ? mourn(c) : forget(c));
    if (!c.show) { const [x, z] = [0, 11]; const p = c.city(x, z); await c.carry(p.x, p.z, null, true); } else await open(c);
  });
}
const pull = (c) => c.play(PIT, async (f) => {
  const st = tags(c); f.kael(0, -2.75, 0, -1); f.shot([0, 1.2, -3.2], { zoom: 0.72, look: 'night', instant: true }); for (let k = 0; k < 3; k++) { c.h._shake(0.1 + k * 0.08, 0.6); c.sfx('clang', -8 + k * 2, 0.5 - k * 0.08); f.puff(0, 0.2, -3.3, [0.4, 0.35, 0.5], 14, 1.4); await c.wait(0.75); }
  await f.focus([0, 1.4, -3.5], 0.9, 0.78); c.sfx('hiss', -2, 0.4); for (let k = 0; k < 9; k++) { f.puff((k % 3 - 1) * 0.4, 0.6 + k * 0.22, -3.2, [0.7, 0.7, 1.5], 8, 1); c.sfx('clang', -26, 2 + (0.7 + k * 0.12) * 0.6); await c.wait(0.14); } const pole = c.rooms[PIT].group.children[0].userData.stake; await c.anim(1.4, (u) => { pole.position.y = u * u * 1.6; pole.rotation.z = sin(u * 30) * 0.03; st.material.opacity = 1 - u; }); pole.visible = false; f.flash([0.7, 0.7, 1], 0.8, 1); c.h._shake(0.4, 0.8); c.sfx('horn', -4, 0.4); await c.wait(0.7);      // những cái tên bay khỏi mặt cọc
});
const feed = (c) => c.play(PIT, async (f) => {
  f.kael(0.1, -2.8, 0, -1); f.shot([0, 1.2, -3.2], { zoom: 0.68, look: 'night', instant: true }); const tg = f.prop('thẻ KAEL', 0, 1.25, -3.2); tg.rotation.x = Math.PI / 2; c.sfx('clang', -4, 0.5); await c.wait(1.1); c.sfx('hiss', -4, 0.4); f.flash([0.3, 0.1, 0.5], 0.9, 1); f.drop(tg);
  // buổi sáng đầu tiên: bát cháo, người ngồi bên giường. Ký ức tan từng thứ một.
  const den = c.rooms[PIT].group; den.visible = false; const z = 40, hole = chose3('memory') === 'KAEL', warm = { tint: [1.15, 1.02, 0.82], glow: true }; f.prop('giường ký ức', 0, 0, z); f.lamp(0.5, 2.2, z + 1.6, 2.4, 8, [1, 0.8, 0.5]); f.shot([0.1, 0.85, z], { zoom: 0.68, look: 'memoryWarm', instant: true });
  if (hole) { c.sfx('hiss', -10, 0.5); await c.wait(2.0); await f.focus([-0.3, 0.7, z - 0.2], 2.0, 0.50); c.h._shake(0.25, 0.8); c.sfx('clang', -4, 0.4); await c.wait(0.8); }      // cái giường đã trống sẵn: cọc cắn vào chỗ khuyết mà nghẹn
  else { const bowl = f.prop('bát cháo', 0.55, 0.6, z + 0.15), me = f.extra('kael', -0.5, z - 0.35, { ...warm, dir: [1, 0.2] }), her = f.extra('maren', 0.95, z + 0.3, { ...warm, dir: [-1, 0] }); me.lift = 0.1; f.kneel(her, true, { sfx: false }); await c.wait(1.8); f.puff(0.95, 0.9, z + 0.3, [1.2, 1, 0.6], 16, 1.4); c.sfx('hiss', -14, 1.2); await f.dissolve(her, 1.1); await c.wait(0.6); f.puff(0.55, 0.7, z + 0.15, [1.2, 1, 0.6], 8, 0.8); f.drop(bowl); f.face(me, 0, 1); await c.wait(0.8); f.puff(-0.5, 0.9, z - 0.35, [1.2, 1, 0.6], 16, 1.4); c.sfx('clang', -20, 2 + (0.5) * 0.6); await f.dissolve(me, 1.1); await c.wait(1.0); }
  den.visible = true; f.flash([0.3, 0.1, 0.5], 0.9, 1); f.shot([0, 1.4, -3.5], { zoom: 0.76, look: 'night', instant: true }); c.sfx('horn', -4, 0.4); c.h._shake(0.4, 1); for (let k = 0; k < 5; k++) { f.puff(0, 0.5 + k * 0.5, -3.3, [0.4, 0.2, 0.7], 12, 1.4); c.sfx('clang', -8, 0.4 + k * 0.05); await c.wait(0.2); } await c.wait(0.5);
});

// ------------------------------------------------------------ Cảnh 11. Kẻ Ăn Tên
async function fight(c) {
  if (c.show) return true;
  const o = c.h.ZONE_OFFSETS[PIT], p = c.h._player.position; p.x = o.x; p.z = o.z + 3; c.h._cam_target = c.h._compute_cam_desired();
  await c.say([K, 'Áo giáp của nó toàn là tên người. Gọi tên thì tên phải thưa.']);
  return c.eater.run();
}
const fall = (c) => c.play(PIT, async (f) => {
  f.kael(-2.4, 1.5, 1, -0.5); f.prop('sắt vụn', 0, 0.01, 0.1); f.shot([0, 0.9, -0.2], { zoom: 0.76, look: 'silver', instant: true }); const l = [['lorcan', -1.6, -0.4], ['aelion', 1.6, -0.4], ['thrain', 0, -1.3]].map(([q, x, z]) => f.extra(q, x, z, { glow: true, tint: [0.75, 0.95, 1.7], dir: [0, 1] })); await c.wait(1.4); await f.focus([0, 1.0, -0.8], 0.9, 0.64); await c.wait(1.2);
  for (const a of l) a.spr.alpha_cut = 0; c.sfx('clang', -16, 2 + (0.8) * 0.6); await c.anim(1.8, (u) => { for (const a of l) a.spr.modulate = new Color(0.75, 0.95, 1.7, 1 - u); }); l.forEach((a) => { a.hidden = true; });
  if (chose('adela') === 'TOLD') { const ha = f.extra('halric', -0.9, -2.6, { dir: [0.5, -1] }); f.kneel(ha); await f.focus([-0.7, 0.9, -2.6], 1.0, 0.64); await c.wait(1.2); await c.say([HA, 'Cậu lên trước đi. Tôi ngồi với con bé thêm một lát.']); await c.wait(1); }      // ông không lên nữa
});

// ------------------------------------------------------------ Cảnh 12. Buổi sáng
const FOLK = [['farmer', -4, 9.5], ['hanna', 3.2, 10.2], ['grandma', -1.4, 11.4], ['maren', 5.6, 8.6], ['farmer', 1.2, 12.6], ['hild', -5.8, 11.8], ['lady', 6.8, 11.6], ['garrod', -2.6, 7.6]];
const crowd = (f) => FOLK.map(([q, x, z], i) => f.extra(q, x, z, { dir: [sin(i * 2.2), cos(i * 1.3)], tint: (q === 'garrod' || q === 'hild') ? undefined : [0.92 - (i % 3) * 0.05, 0.88, 0.84] }));
async function square(c, f) { const p = c.city(0.4, 14); c.h._set_clock(24 * 60 - 1); c.h._set_clock(7.6 * 60); await c.carry(p.x, p.z, () => { c.h._fade_rect.color.a = 1; }, true); await c.play(c.city(0, 3), (q) => { for (const id of ['nessa_out', 'garrod_out', 'pia']) q.take(id).hidden = true; return f(q); }); }
const mourn = (c) => square(c, async (f) => {
  const l = crowd(f), ga = l[7], ne = f.extra('nessa', -0.2, 8.4, { dir: [0, 1] }); f.kael(4.4, 13, -0.6, -1); f.extra('seraphina', 5.5, 12.4, { dir: [-0.6, -1] }); f.shot([0, 1.1, 9.2], { zoom: 1.02, look: 'dawn', instant: true }); await c.wait(2.4);      // cả quảng trường đứng im
  await f.focus([-0.2, 1.0, 8.4], 0.9, 0.64); await c.say([NE, 'Joric?']); f.face(l[2], 0.6, -1); await f.focus([-1.2, 1.0, 11.2], 0.9, 0.66); await c.say(['Bà cụ', 'Sylmae. Sylmae ơi, áo con bà đan xong rồi.']);
  await f.focus([0, 1.1, 9.2], 1.0, 1.08); for (const [i, a] of l.entries()) { f.face(a, cos(i * 2.7), sin(i * 2.7)); c.sfx('clang', -26, 2 + (0.5 + i * 0.07) * 0.6); await c.wait(0.28); } await c.say(['Dân trấn', 'Bofra! ... Naeris! ... Hulda! ... Ilven!']); await c.wait(1.6);      // tiếng gọi lan ra, không ai trả lời
  await f.focus([-1.5, 1.1, 5.8], 1.0, 0.72); const la = f.prop('đèn tượng', -1.7, 0.65, 5.5); la.rotation.z = 1.2; await f.walk(ga, -1.7, 6.0, 0.9); f.face(ga, 0, -1); f.kneel(ga); c.sfx('clang', -16, 1.4); await c.wait(1); f.kneel(ga, false); la.rotation.z = 0; la.position.set(ga.x + 0.05, f.o.y + 0.85, ga.z - 0.3); await f.focus([-0.8, 2.2, 4.2], 2.4, 0.76); await c.wait(1.6);      // tượng Elf không còn tay để treo
  if (TRACES.some((k) => chose(k) === 'KEPT')) { const who = chose('joric') === 'KEPT' ? [NE, 'Cậu đã đọc chữ trong chiếc nhẫn. Rồi cậu bảo tôi giữ cho kỹ.'] : chose('dorgrin') === 'KEPT' ? [GA, 'Cậu bảo tôi bán cái đe đi.'] : [HI, 'Cậu cầm cái mũ. Rồi cậu treo nó lại.']; const a = who[0] === NE ? ne : who[0] === GA ? ga : l[5]; a.look(c.h._player.position); f.turn(a.x - c.h._player.position.x, a.z - c.h._player.position.z); await f.focus([a.x - f.o.x, 1.05, a.z - f.o.z], 0.9, 0.64); await c.say(who); await c.wait(0.8); }
});
const forget = (c) => square(c, async (f) => {
  const l = crowd(f); f.kael(4.4, 13, -0.6, -1); f.extra('seraphina', 5.5, 12.4, { dir: [-0.6, -1] }); f.shot([0, 1.1, 9.2], { zoom: 1.0, look: 'dawn', instant: true }); const go = l.slice(0, 6).map((a, i) => f.walk(a, FOLK[i][1] + (i % 2 ? -5 : 5), FOLK[i][2] + (i % 3 - 1), 1.1)); await c.wait(2.4);      // chợ họp như thường
  await f.focus([-0.8, 1.1, 6.8], 0.9, 0.72); await f.walk(l[7], -1, 7.6, 1.2); f.face(l[7], 0.4, -1); await c.wait(0.5); c.sfx('hiss', -14, 2); f.puff(-0.6, 0.9, 7, [0.8, 0.9, 1], 4, 0.35); await c.wait(0.9); f.walk(l[7], -6, 9.4, 1.2); await f.focus([-0.2, 2.0, 4.6], 1.8, 0.80); await c.wait(0.8); await Promise.all(go);      // có người nhổ nước bọt dưới chân tượng Lùn
}).then(() => cut(c, INN, [-0.6, 1.4], async (f) => {
  const ne = f.take('nessa'); ne.x = f.o.x + 0.45; ne.z = f.o.z - 1.45; f.face(ne, -0.6, 0.7); f.kael(-0.4, 1.1, 0.2, -1); f.shot([-0.4, 0.82, -0.55], { zoom: 0.74, look: 'dawn', instant: true }); f.open(); await c.wait(1.6); await f.focus([0.1, 1.0, -0.6], 0.9, 0.64); f.face(ne, -0.3, 1); await c.wait(0.9); await c.say([NE, 'Khách mới hả? Cậu tên gì?']); await c.wait(1);
}));

// ------------------------------------------------------------ dấu trấn
export async function stamp(c) {
  if (c.live) return; const told = chose('adela') === 'TOLD';
  await c.scene(async () => {
    page(c); const b = book(c);
    await c.play(HALL, async (f) => {
      const am = f.take('ambrose'), ha = told ? null : f.take('halric_hall'); f.kael(0.35, 0.1, 0, -1); f.face(am, 0, 1); const pa = f.prop('giấy trấn', 0.72, 0.88, -1.05); f.shot([0.2, 1.0, -1.3], { zoom: 0.74 }); if (ha) { await f.walk(ha, 1.75, -2.3, 1.2); f.face(ha, -0.6, 1); } await c.wait(0.6);
      const st = f.prop('dấu trấn', 0.78, 1.3, -0.9); await f.focus([0.74, 0.92, -1.0], 0.8, 0.36); await c.anim(0.5, (u) => { st.position.y = f.o.y + 1.3 - 0.41 * u * u; }); c.sfx('clang', -4, 0.7); c.h._shake(0.05, 0.12); await c.wait(0.4); f.prop('sáp trấn', 0.78, 0.892, -0.9); await c.anim(0.4, (u) => { st.position.y = f.o.y + 0.89 + 0.6 * u; }); f.drop(st); await c.wait(0.8);
      await f.focus([0.4, 1.05, -1.3], 0.8, 0.70);
      if (told) await c.say([AM, pulled() ? 'Ông ấy không lên. Tôi đóng thay. Từ nay chắc tôi đóng luôn.' : 'Thị trưởng đâu rồi nhỉ? ...Trấn này có thị trưởng không?']); else await c.say([HA, pulled() ? 'Cầm lấy, đi đi. Đêm nay tôi phải đứng rào.' : 'Dấu đây. Cậu là... Thôi, giấy ghi rồi.']);
      f.drop(pa); await f.focus([-0.05, 0.87, -1.1], 1.0, 0.44); await f.focus([-0.42, 0.87, -0.93], 2.2, 0.34); c.sfx('hiss', -24, 0.8); await c.wait(2.2); void b;      // mọi dòng đã khô, chữ KAEL vẫn ướt
    });
    S.give_item(SEAL); c.done(AT.xong); c.h._toast('Hoàn thành: Thị Trấn Quên Tên'); await c.say([SE, 'Aurelia ở bên kia Sông Gương. Đi thôi, trước khi có ai hỏi tên ngươi lần nữa.']);
  });
}

/** Nhổ cọc rồi thì rào không còn gì giữ: đêm sau quái vào tới Xóm Nam. */
export function endTick(c, pos, dt, room, out) {
  if (room?.id === PIT) { const p = c.rooms[PIT].group.children[0].userData.stake; p.visible = !pulled(); p.position.y = p.rotation.z = 0; tags(c).material.opacity = 1; }
  if (stage() === AT.hầm && room?.id === PIT && chose('stake') && !c.eater.on) { vault(c); return; }      // tải lại bản lưu giữa trận
  if (!out || c.fighting || !pulled() || stage() < AT.xong || g('raid') || !c.h._is_night) return;
  const p = c.city(0, 46); if (dist(p, pos) > 34) return;
  c.scene(async () => {
    const { x, z } = pos; c.sfx('horn', -6, 0.6); await c.say(['Lính gác', 'Rào thủng rồi! Chúng vào Xóm Nam!']);
    if (await c.waves([[['goblin', x - 6, z + 5], ['goblin', x + 6, z + 5], ['goblin_bow', x, z + 9]], [['goblin', x - 7, z], ['goblin', x + 7, z], ['orc', x + 2, z + 9]]], { x, z }, 46)) { s('raid', 1); raided(); await c.say(['Người phụ nữ', 'Ba năm rồi không ai phải cài then. Nhà bên kia quên cài.'], ['Người phụ nữ', 'Ở đó có ba đứa nhỏ.']); c.save(); }
  });
}
export const endClip = { vault, stamp };
