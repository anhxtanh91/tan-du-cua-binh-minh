// Đưa một bản đồ (JSON của F2) về đủ mọi cảnh của game: thành phố, đường, xóm, sân đua, trại quái, rào chắn, đảo… Cảnh nào bản đồ đã có thì thôi.
// Bản đồ kèm game đã chạy sẵn các bước này lúc dựng (tools/pack-map.mjs); chỉ bản nháp cũ của người chơi mới phải chạy lại khi vào game.
import { settleIsles } from '../sea/islands.js';
import { decorate } from './deco.js';
import { settleFarm } from './farmVillage.js';
import { settleGates } from './gateKit.js';
import { freshGrave } from './graveyard.js';
import { settleHamlets } from './hamlets.js';
import { plan, settleRelief } from './highland.js';
import { settleKnolls } from './knolls.js';
import { unpack } from './pack.js';
import { RACE, settleRace } from './raceGround.js';
import { shrink, wide } from './shrink.js';
import { loadSpots } from './spots.js';
import { dropStray } from './strayRoad.js';
import { TOWNS, settleTowns } from './towns.js';
import { settleRivers } from './rivers.js';
import { settleVale } from './vale.js';
import { unflipLand } from './villageLand.js';
import { settleBands } from './warbands.js';
import { settleCove } from './wreckCove.js';
import { loadZones } from './zones.js';

/** Các khoá ghi trong JSON của một bản đồ đã đủ cảnh. */
export const DONE = { village: 2, beach: 1, deco: 1, farm: 1, grave: 1, race: RACE, xom: 1, quai: 1, gates: 1, isles: 1, cao: 2, doi: 1, cove: 1 };
const done = (d) => !wide(d) && Object.entries(DONE).every(([k, v]) => d[k] >= v) && TOWNS.every((t) => d.towns?.some((q) => q.id === t.id));

/** Cao thấp nặn mất vài giây: ready là phần đã nặn từ lần trước cho đúng bản đồ này, made là phần vừa nặn, để worldMap.js cất lại. */
export const lift = { ready: null, made: null };
/** d: bản đồ, đã mở gói hay chưa đều được; base: bản đồ gốc kèm game, đã mở gói, chưa dựng gì (chỉ cần khi d.race là 1). */
export function settleMap(d, base) {
  if (done(d)) { loadZones(d.zones, d.song); loadSpots(d.spots); return { ...d, towns: unpack({ towns: d.towns }).towns }; }
  if (d.terrain?.run || d.hills) d = unpack(d);
  d = settleTowns(wide(d) ? shrink(d) : d);
  if (d.village === 1) d = unflipLand(d);
  if (!d.beach) d = dropStray(d);
  if (!d.deco) d = decorate(d);
  if (!d.farm) d = settleFarm(d);
  if (!d.grave) d = freshGrave(d);
  if (!(d.race >= RACE)) d = settleRace(d, base);
  if (!d.xom) d = settleHamlets(d);
  if (!d.quai) d = settleBands(d);
  // bản nháp đã nặn cao thấp theo dòng sông cũ thì giữ sông cũ: đồi, cốt đất và nét sửa của người chơi đều bám theo nó
  const redraw = !d.song && !(d.cao >= 2);
  loadZones(d.zones, d.song); loadSpots(d.spots);
  if (!d.gates) d = settleGates(d);
  if (!d.isles) d = settleIsles(d);
  if (redraw) { d = settleRivers(d); loadZones(d.zones, d.song); }
  if (redraw) d = settleVale(d);
  if (!(d.cao >= 2)) d = settleRelief(d, lift.ready ?? (lift.made = plan(d)));
  if (!d.doi) d = settleKnolls(d);
  if (!d.cove) d = settleCove(d);
  return { ...d, ...DONE };
}
