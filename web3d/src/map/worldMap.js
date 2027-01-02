// Bản đồ tự xây: vật đặt thêm, vật có sẵn bị xoá / dời, địa hình đắp đào, chỗ ra quái.
// Dữ liệu là một JSON. Trò chơi nạp public/map/ch1.json; bản nháp của chế độ xây dựng (localStorage) được ưu tiên.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Color, Dict, Rect2, Vector3 } from '../ch1/gd.js';
import { colliderGeometry } from '../physics.js';
import { Prefabs, TREE, TRUNK } from './prefabs.js';
import { CELL, Terrain, WATER } from './terrain.js';
import { fitFall } from './falls.js';
import { fixFalls } from './fallfix.js';
import { DONE, lift, settleMap } from './settle.js';
import { carve, dress, inTheWay, isClimb } from './climb.js';
import { Props } from './props.js';
import { relief } from './relief.js';
import { decode } from './mapFile.js';
import { DRAFT, Draft, box, read } from './draft.js';
import { drape, foot } from './slides.js';
import { dirOf, standing } from './gateKit.js';
import { saveZones } from './zones.js';
import { saveSpots } from './spots.js';
import { growIsle, inSea } from '../sea/islands.js';
import { Grove } from './grove.js';
import { Mow } from './mow.js';
import { WILD, Wild } from './wild.js';
import { Flora } from './flora.js';
import { MAX_TIERS, TIER } from './mesa.js';
import { pack, unpack } from './pack.js';
import { fitShore } from './shorefit.js';
import { BEACH, SEA, shapeSea } from './sea.js';
import { LAND } from './frontier.js';
import { PLANS, cleared, home, within } from './towns.js';
import { onTrail } from './turn.js';
import { stableYard } from '../horse/data.js';
import { quiet } from '../ch1/wildBoss.js';
import { MOBS, mobCfg } from './mobs.js';
import { bed } from './footing.js';

const spot2 = (p) => `${Math.floor(p.x / 2)},${Math.floor(p.z / 2)}`;
/** Mặt sàn của mẫu vươn xa gốc nhất bao nhiêu: đứng ngoài tầm đó thì khỏi dò (deckAt). */
const reach = (pre) => pre.reach ??= Math.max(...pre.decks.map(({ M: { elements: m }, w, d }) => Math.hypot(m[12], m[13], m[14]) + Math.hypot(w, d))) + 1;
const VIEW = 170;                         // vật xa hơn chừng này (m) chìm trong sương, khỏi giữ trong cảnh
export { MOBS };
const RESPAWN = 90, FAR = 14, WAKE = 64, SLEEP = 78;

/** Khoá nhận ra bản đồ đang mở, để tấm bản đồ đã chụp (chart.js) lần sau khỏi chụp lại. */
export let mapKey = 'gốc';
export { box };
const stamp = (...l) => { let a = 7, n = 0; for (const s of l) { for (let i = 0; i < s.length; i += 3) a = (Math.imul(a, 31) + s.charCodeAt(i)) | 0; n += s.length; } mapKey = `${n} ${a}`; };
export async function readDraft() {
  try { const s = await read(); if (s) { stamp(...s.text); return s.d; } } catch { /* trình duyệt chặn lưu */ }
  try { const s = localStorage.getItem(DRAFT); if (s) stamp(s); return JSON.parse(s); } catch { return null; }
}
/** Bản nháp đọc được: bản bây giờ, hoặc bản hồi đất còn rộng 6,4 km (shrink.js đưa về khung bây giờ). Cũ hơn nữa thì hình thế lục địa đã khác hẳn. */
export const usable = (d) => !!d && d.version === 3 && d.big >= 1;
/** Bản đồ kèm theo game. Bản dựng xong đọc map/ch1.bin.gz: vẫn là ch1.json nhưng đã trải sẵn mọi cảnh và nén gọn (tools/pack-map.mjs); lúc phát triển (npm run dev) thì đọc thẳng ch1.json. */
const raw = async () => {
  for (const f of ['ch1.json.gz', 'ch1.json']) try {
    const r = await fetch(`./map/${f}`); if (!r.ok) continue;
    const b = await r.blob(), [x, y] = new Uint8Array(await b.slice(0, 2).arrayBuffer());      // máy chủ có khi đã tự giải nén
    return JSON.parse(x === 0x1f && y === 0x8b ? await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text() : await b.text());
  } catch { /* thử file kia; npm run dev trả trang HTML cho file không có */ }
  return {};
};
let base = null, plain = {}, origin = 'gốc';
const shipped = () => base ??= import.meta.env.DEV ? raw() : fetch('./map/ch1.bin.gz').then((r) => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then((b) => { origin = `gốc ${b.byteLength} ${new Uint32Array(b, 0, b.byteLength >> 2).reduce((a, v) => (Math.imul(a, 31) + v) | 0, 7)}`; return decode(b); }).catch(raw);
export async function loadMapData() {
  const own = await readDraft();
  // cất lại một bản trước khi đổi khung đất hay bỏ bản quá cũ, phòng khi cần lấy lại
  if (own && !(own.big >= 2)) await box('readwrite', (o) => o.put(JSON.stringify(own), DRAFT + (own.big ? '_rong' : '_nho'))).catch(() => {});
  if (!usable(own)) { const d = await shipped(); mapKey = origin; return d; }
  if (!(own.cao >= 2)) lift.ready = await box('readonly', (o) => o.get('cao')).then((c) => (c?.key === LIFT + mapKey ? c.plan : null)).catch(() => null);
  if (own.race === 1) plain = unpack(await raw());      // sân đua kiểu cũ: phải so với bản đồ gốc mới gỡ ra được
  return own;
}
const LIFT = '4 ';      // đổi cách nặn đất (highland.js) thì tăng số này
/** Bản đồ kèm theo game, để "xoá hết" trở về. */
export const baseMap = async () => unpack(structuredClone(await shipped()));

export class WorldMap {
  constructor(world, physics, host, data = {}) {
    this.world = world;
    this.physics = physics;
    this.host = host;
    this.group = new THREE.Group();
    world.zoneGroup('').add(this.group);
    this.grove = new Grove(this);
    this.terrain = new Terrain(this.group, physics.colliders, world, world.creekBed());
    this.prefabs = new Prefabs(world, physics);
    this.objects = [];
    this.spawns = [];
    this.removed = new Set();
    this.mobs = [];
    this.mow = new Mow(this);
    this.wild = new Wild(this, world.zoneGroup(''));
    this.flora = new Flora(this, world.zoneGroup(''));
    this.ray = new THREE.Ray();
    this.down = new THREE.Vector3(0, -1, 0);
    physics.map = this;
    this.load(data);
  }

  // ------------------------------------------------------------ dữ liệu
  /** San nền dưới các thành phố theo chỗ đang đứng (làng trên mặt biển thì không có nền). */
  footing() { bed(this.towns.filter((t) => !PLANS[t.id].bay).map((t) => ({ ...PLANS[t.id], x: t.x, z: t.z })), this.terrain); }
  load(d = {}) {
    if (this.draft) this.draft.fresh = true;
    d = settleMap(d, plain);
    if (lift.made) { const plan = lift.made; box('readwrite', (o) => o.put({ key: LIFT + mapKey, plan }, 'cao')).catch(() => {}); }
    lift.made = lift.ready = null;
    relief.load(d.relief); carve(d.objects ?? []);
    this.towns = d.towns; this.song = d.song;
    this.terrain.built = (x, z) => this.towns.some((t) => !PLANS[t.id].bay && !(PLANS[t.id].port && home(t)) && within(t, x, z));
    this.terrain.paved = (x, z) => this.towns.some((t) => within(t, x, z, 0) && !PLANS[t.id].QUAY || PLANS[t.id].QUAY && Math.abs(z - t.z) <= PLANS[t.id].QUAY.z && PLANS[t.id].edge(t.x - x, z - t.z) < 0);      // mặt bằng lật trái phải so với toạ độ bản đồ
    this.terrain.docked = this.towns.some((t) => PLANS[t.id].port && home(t));
    this.mow.reset();
    this.wild.clear();
    this.flora.clear();
    for (const o of [...this.objects]) this.remove(o);
    this.physics.batch(() => {
      for (const r of [...this.removed]) this.restore(r);
      for (const r of d.removed || []) this.erase(r);
    });
    this.terrain.mesa.load(d.mesa, d.hills);
    this.terrain.peaks.load(d.peaks);
    // mỗi bước dưới đây đều sửa đất, bờ biển: gom lại dựng một lần
    const T = this.terrain;
    T.hold = T.hazy = true;
    T.load(d.terrain);
    for (const m of d.mend ?? []) this.mend(m);
    for (const t of this.towns) if (PLANS[t.id].shore) fitShore(T, t, PLANS[t.id], home(t));
    T.hold = false; T.flush(); T.hazy = false;
    this.footing();
    if (this.loaded) T.clearHaze();      // nạp lại trong F2: đang nhìn từ trên cao
    this.loaded = true;
    for (const o of d.objects || []) this.add({ ...o });
    this.spawns = (d.spawns || []).filter((s) => MOBS[s.k]).map((s) => ({ ...s }));
    this.settle();
    this.rebuild();
    if (!d.falls && fixFalls(this)) this.rebuild();
    this.clearTowns();
    this.wild.reset();
    this.onTowns?.(this.towns);
  }
  /** Thành phố vừa rời khỏi hay đặt vào khung m (chỉ số đỉnh): biển quanh đó đo lại khoảng cách tới bờ, để bờ mới có bãi thoải chứ không đứng vách. */
  mend(m) {
    if (this.towns.some((t) => PLANS[t.id].port && home(t) && within(t, Math.min(Math.max(t.x, m[0] * CELL), m[2] * CELL), Math.min(Math.max(t.z, m[1] * CELL), m[3] * CELL)))) return;      // bến đá của cảng: nước sâu ngay chân bến
    shapeSea(this.terrain, m, CELL, (ix) => ix * CELL < LAND.x0, null, 0.6);
    this.terrain.flush();
  }
  /** Cây cỏ có sẵn dưới chân thành phố và trên đường vào cổng, và chỗ thành phố khoét ra làm biển, thì ẩn; dời thành phố đi thì mọc lại. */
  clearTowns() {
    this.relaid = 0;
    const back = [], gone = [], hid = this.townHid ??= new Set(), P = this.prefabs, out = (e) => cleared(this.towns, e.at.x, e.at.z) || stableYard(e.at.x, e.at.z) || (e.at.x > 50 && onTrail(e.at.x, e.at.z, 2.2))
      || this.terrain.get(Math.round(e.at.x / CELL), Math.round(e.at.z / CELL))?.q > BEACH      // chỗ vừa khoét thành biển
      || inTheWay(e.at.x, e.at.z) || relief.views.some((v) => Math.hypot(v.x - e.at.x, v.z - e.at.z) < 90) && this.terrain.get(Math.round(e.at.x / CELL), Math.round(e.at.z / CELL))?.p[1] > 0.4;      // đường mòn lên mỏm
    for (const e of hid) if (this.removed.has(e.ref) || !out(e)) { if (!this.removed.has(e.ref)) P.setHidden(e, false, { setRemoved: (l) => back.push(...l) }); hid.delete(e); }
    for (const e of P.ents.values()) if (e.sprite && !e.off && out(e)) { P.setHidden(e, true, { setRemoved: (l) => gone.push(...l) }); hid.add(e); }
    this.physics.setRemoved(back, false); this.physics.setRemoved(gone, true);
  }
  /** brief: bỏ các dãy số dài (đất, đồi, cao độ), draft.js cất riêng từng mảnh. */
  toJSON(brief = false) {
    brief = brief === true;      // JSON.stringify cũng gọi toJSON(khoá)
    const r = (v) => Math.round(v * 1000) / 1000;
    return {
      version: 3,
      turned: 1,
      big: 2,
      falls: 1, ...DONE, ...(this.song ? { song: 1 } : {}),
      ...saveZones(), ...saveSpots(),
      towns: this.towns,
      objects: this.objects.map((o) => ({ p: o.p, x: r(o.x), z: r(o.z), g: r(o.g), dy: r(o.dy), r: r(o.r), s: r(o.s), ...(o.w ? { w: o.w } : {}), ...(o.n ? { n: o.n } : {}) })),
      removed: [...this.removed],
      spawns: this.spawns.map((s) => ({ k: s.k, x: r(s.x), y: r(s.y), z: r(s.z), n: s.n, r: s.r, ...(s.l ? { l: s.l } : {}) })),
      terrain: this.terrain.toJSON(brief),
      ...(relief.on ? { relief: relief.toJSON(brief) } : {}),
      ...(brief ? {} : { mesa: this.terrain.mesa.toJSON() }),
      peaks: this.terrain.peaks.toJSON(),
    };
  }
  /** Xong thì trả về true, hoặc false nếu trình duyệt không cho lưu. */
  save() { return (this.draft ??= new Draft(this)).save(); }

  /** Vật ở xa Kael thì gỡ khỏi cảnh cho nhẹ (cả bản đồ có mấy nghìn vật); all: chế độ xây dựng cần thấy hết. */
  gather(p, all) {
    if (all) { if (this.near !== true) { for (const o of this.objects) if (!o.pre.inst && !o.pre.isle) this.group.add(o.obj); this.grove.gather({ x: 0, z: 0 }, Infinity); } this.near = true; return; }
    if (this.near && this.near !== true && this.near.n === this.objects.length && Math.hypot(p.x - this.near.x, p.z - this.near.z) < 12) return;
    this.near = { x: p.x, z: p.z, n: this.objects.length };
    this.grove.gather(p, VIEW + 20);
    for (const o of this.objects) if (!o.pre.inst && !o.pre.isle) { const on = Math.hypot(o.x - p.x, o.z - p.z) < VIEW; if (on !== (o.obj.parent === this.group)) { if (on) this.group.add(o.obj); else this.group.remove(o.obj); } }
  }
  /** Chụp bản đồ (chart.js): chỉ giữ trong cảnh những vật cách (x, z) dưới far mét. Xong thì đặt near = null để gather() xếp lại quanh Kael. */
  around(x, z, far) {
    this.grove.gather({ x, z }, far);
    for (const o of this.objects) if (!o.pre.inst && !o.pre.isle) { const on = Math.hypot(o.x - x, o.z - z) < far; if (on !== (o.obj.parent === this.group)) { if (on) this.group.add(o.obj); else this.group.remove(o.obj); } }
  }
  /** Người chơi (hay máy quay của F2) đang ở p: dựng dần đất, núi quanh đó. */
  stream(p, ms = 4, all = false) {
    if (this.relaid && performance.now() > this.relaid) this.clearTowns();      // vừa dời một lối leo
    this.gather(p, all);
    this.terrain.stream(p, ms);
    this.terrain.mesa.stream(p, ms, all);
    this.wild.stream(p, ms);
    this.flora.stream(p, ms > 50 ? ms : 2);
  }
  /** Một ô cây hoang vừa mọc: bỏ cây đã xoá, cho đứng theo mặt đất, chặn người, chém được. */
  sprout({ ents, ims }) {
    for (const e of ents) if (this.removed.has(e.ref)) this.prefabs.setHidden(e, true, this.physics);
    if (!this.terrain.empty) for (const e of ents) this.seat(e);
    if (this.trunks) for (const e of ents) this.wall(e);
    this.mow.plant(ims);
  }
  uproot({ ents, ims }) {
    for (const e of ents) { this.shifted?.delete(e); this.townHid?.delete(e); if (this.trunks && TREE.test(e.sprite.tex)) { const k = spot2(e.at), l = this.trunks.get(k)?.filter((q) => q !== e); if (l?.length) this.trunks.set(k, l); else this.trunks.delete(k); } }
    this.mow.uproot(new Set(ims));
  }

  // ------------------------------------------------------------ đảo ngoài khơi (sea/islands.js)
  /** Chỉ F2 mới hiện đảo ở đây; lúc lái tàu thì sea/voyage.js dựng lấy theo đúng các vật này. */
  showIsles(on) { this.isles = on; for (const o of this.objects) if (o.pre.isle) { if (on) this.group.add(o.obj); else { this.group.remove(o.obj); this.sink(o); } } }
  /** Dựng hình một đảo chưa có hình, gần p trước. Đảo đang xoay dở thì chỉ xoay tạm cả khối, đứng yên rồi mới dựng lại cho cây quay mặt đúng hướng. */
  raiseIsle(p) {
    let best = null, m = 1e9;
    for (const o of this.objects) if (o.pre.isle && o.shape !== `${o.p}@${o.r}`) { if (o.shape && o.still !== o.r) { o.still = o.r; continue; } const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < m) { m = d; best = o; } }
    if (!best) return;
    this.sink(best);
    best.obj.add(best.pre.make(best.r)); best.shape = `${best.p}@${best.r}`; best.lean = best.r;
    this.place(best);
  }
  sink(o) { for (const g of [...o.obj.children]) { g.userData.free?.(); o.obj.remove(g); } o.shape = null; o.lean = o.r; }

  // ------------------------------------------------------------ vật thể
  /** Mặt đất (kể cả chỗ đã đắp) ở bậc đất có độ cao gốc g. */
  surface(x, z, g) { return this.terrain.sample(x, z)?.y ?? this.terrain.land(x, z, g + 0.6) ?? g; }

  /** o: {p: mẫu, x, z, g: độ cao đất gốc, dy: nâng thêm, r: góc quay (độ), s: cỡ}. Trả về null nếu mẫu không còn. */
  add(o) {
    const pre = this.prefabs.get(o.p);
    if (!pre) { console.warn('không còn vật mẫu', o.p); return null; }
    o.dy ??= 0; o.r ??= 0; o.s ??= 1;
    o.pre = pre;
    o.obj = this.body(pre);
    o.made = o.p;
    if (!pre.inst && (!pre.isle || this.isles)) this.group.add(o.obj);           // cây đá do grove.js vẽ, obj chỉ giữ vị trí nên không cần nằm trong cảnh
    this.objects.push(o);
    this.place(o);
    return o;
  }
  /** Hình của vật: cây đá thì chỉ là chỗ giữ vị trí, grove.js vẽ gộp. */
  body(pre) { if (pre.isle) return new THREE.Group(); if (!pre.inst) return pre.make(); const g = new THREE.Group(); g.matrixAutoUpdate = false; return g; }
  /** Mặt sàn (map/stilts.js) nằm dưới điểm (x, z): độ cao, hoặc null. */
  deckAt(x, z) {
    let best = null;
    const v = new THREE.Vector3();
    for (const o of this.objects) if (o.pre.decks?.length && Math.hypot(x - o.x, z - o.z) < reach(o.pre) * o.s) for (const d of o.pre.decks) {
      const m = d.M.elements;
      v.set(x, o.y, z); o.obj.worldToLocal(v);
      v.y = m[13] - ((v.x - m[12]) * m[4] + (v.z - m[14]) * m[6]) / m[5];       // điểm trên mặt sàn (sàn có thể dốc)
      const y = o.y + v.y * o.s;
      v.applyMatrix4(d.inv);
      if (Math.abs(v.x) > d.w || Math.abs(v.z) > d.d) continue;
      if (best === null || y > best) best = y;
    }
    return best;
  }
  /** Đồ đạc thì đứng được trên sàn; thuyền, cầu, sàn, thác, đất lở thì không. */
  stands(pre) { return !pre.isle && !pre.float && !pre.bridge && !pre.fall && !pre.drape && !pre.hill && !pre.inst && !pre.decks; }
  place(o) {
    if (o.town) { o.town.place(o); return; }      // một món trong thành phố đã phá nhóm (townEdit.js)
    if (o.pre.isle) { Object.assign(o, inSea(o.x, o.z)); if (o.s !== 1 && this.objects.includes(o)) { o.p = growIsle(o.p, o.s); o.s = 1; } }
    // thác đổi hình theo vách: mã vật đổi thì dựng lại
    if (o.made !== o.p) {
      if (!o.pre.isle) o.obj.removeFromParent();
      o.pre = this.prefabs.get(o.p);
      if (o.pre.isle) this.sink(o); else this.group.add(o.obj = this.body(o.pre));
      o.made = o.p;
    }
    // cầu gác theo mặt bờ chứ không chìm xuống lòng sông
    const s = this.terrain.sample(o.x, o.z);
    if (o.pre.isle) o.y = -SEA; else if (o.pre.fall) o.y = o.g + o.dy;
    else o.y = (s?.wet && o.pre.float ? s.lev + (+o.pre.float % 1) * o.s : s?.wet && (o.pre.bridge || o.dy < -3) ? s.b : this.surface(o.x, o.z, o.g)) + o.dy;
    const deck = this.stands(o.pre) ? this.deckAt(o.x, o.z) : null;
    if (deck !== null) o.y = deck + o.dy;
    o.decked = deck;
    o.obj.position.set(o.x, o.y, o.z);
    // cây, đá là hình đứng quay về máy quay: xoay tức là lật ngang
    const flip = (o.pre.sprite || o.pre.face) && Math.round(o.r / 15) % 2 !== 0;
    o.obj.rotation.y = o.pre.sprite || o.pre.face ? 0 : THREE.MathUtils.degToRad(o.r);
    o.obj.scale.set(flip ? -o.s : o.s, o.s, o.s);
    if (o.pre.isle) o.obj.rotation.y = THREE.MathUtils.degToRad(o.r - (o.lean ?? 0));
    if (o.pre.person) { o.obj.rotation.y = 0; const k = dirOf(o.r); if (o.dir !== k) { o.dir = k; o.obj.clear(); o.obj.add(standing(o.pre.person, k)); } }
    // cây trên đồi vẫn quay mặt về máy quay khi đồi xoay
    if (o.pre.hill) for (const m of o.obj.children) if (m.userData.face) {
      const M = m.userData.face, p = new THREE.Vector3().setFromMatrixPosition(M);
      m.matrix.makeRotationY(-o.obj.rotation.y).multiply(M).setPosition(p);
    }
    if (isClimb(o.p)) { if (this.objects.includes(o)) { carve(this.objects); this.relaid = performance.now() + 600; } dress(o, Props); }
    if (o.pre.drape) drape(o, (x, z) => this.skyline(x, z, false));
    if (o.pre.inst) { this.grove.dirty = true; o.obj.updateMatrix(); }
    o.obj.updateMatrixWorld(true);
    if (o.pre.decks && this.objects.includes(o)) this.restand();
  }
  /** Sàn vừa đặt, dời hay gỡ: đồ đứng trên đó lên xuống theo. */
  restand() { for (const o of this.objects) if (this.stands(o.pre) && this.deckAt(o.x, o.z) !== o.decked) this.place(o); }
  /** Độ cao nhìn từ trên xuống: đỉnh đồi, núi (moved: kể cả đồi đã dời), mặt nước nếu là sông hồ. */
  skyline(x, z, moved = true) {
    const T = this.terrain, s = T.sample(x, z), r = T.raw(x, z, 60);
    let y = r.w ?? r.y ?? 0;
    if (s && (s.hill || y < s.b + 0.6)) y = s.wet ? s.lev : s.y;
    if (moved) for (const o of this.objects) if (o.pre.hill && Math.hypot(o.x - x, o.z - z) < 14 * o.s) return Math.max(y, this.placedTop(x, z, y + 30) ?? y);
    return y;
  }
  /**
   * Hình của quả đồi có sẵn (kể cả đã dời) đọc ra lưới mảng đồi, để cọ đồi sửa được nó: các đỉnh {ix, iz, n}, đất gốc b và cây trên đồi.
   * s: {e} vật có sẵn hoặc {o} vật đã đặt.
   */
  hillGrid({ e, o }) {
    const pre = o ? o.pre : this.prefabs.get(this.prefabs.idOf(e)), M = o ? o.obj.matrixWorld : new THREE.Matrix4().makeTranslation(e.at.x, e.at.y, e.at.z);
    const pos = [], v = new THREE.Vector3(), box = new THREE.Box3();
    for (const m of pre.make().children) {
      if (!m.isMesh || m.userData.face) continue;
      const p = m.geometry.attributes.position, ix = m.geometry.index;
      for (let k = 0, n = ix ? ix.count : p.count; k < n; k++) { v.fromBufferAttribute(p, ix ? ix.getX(k) : k); if (!m.matrixAutoUpdate) v.applyMatrix4(m.matrix); v.applyMatrix4(M); box.expandByPoint(v); pos.push(v.x, v.y, v.z); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const bvh = new MeshBVH(geo), b = e ? e.y : o.g, cells = [];
    for (let iz = Math.ceil(box.min.z / CELL); iz * CELL < box.max.z; iz++) for (let ix = Math.ceil(box.min.x / CELL); ix * CELL < box.max.x; ix++) {
      this.ray.origin.set(ix * CELL, box.max.y + 1, iz * CELL);
      this.ray.direction.copy(this.down);
      const y = bvh.raycastFirst(this.ray, THREE.DoubleSide)?.point.y;
      if (y > b + 0.6) cells.push({ ix, iz, n: THREE.MathUtils.clamp(Math.round((y - b) / TIER), 1, MAX_TIERS) });
    }
    return { b, cells, box, trees: pre.kids.map((k) => { v.copy(k.at).applyMatrix4(M); return { p: k.ref, x: v.x, z: v.z, g: b, dy: 0, r: 0, s: o?.s ?? 1 }; }) };
  }
  /** Chân sườn để đặt dòng đất đá lở. */
  slope(x, z) { return foot((a, b) => this.skyline(a, b, false), x, z); }
  fall(x, z, w) { return fitFall((a, b) => this.skyline(a, b), x, z, w); }
  remove(o) {
    this.group.remove(o.obj);
    this.objects.splice(this.objects.indexOf(o), 1);
    this.grove.dirty = true;
    if (o.pre.decks) this.restand();
    if (isClimb(o.p)) { carve(this.objects); this.relaid = performance.now() + 600; }
  }
  erase(ref) {
    const e = this.prefabs.find(ref);
    if (!e && !ref.startsWith(WILD)) return null;
    this.removed.add(ref);
    if (!e) return null;
    this.prefabs.setHidden(e, true, this.physics);
    if (e.hill) this.terrain.reland();
    return e;
  }
  restore(ref) {
    this.removed.delete(ref);
    const e = this.prefabs.find(ref);
    if (e) { this.prefabs.setHidden(e, false, this.physics); if (e.hill) this.terrain.reland(); }
  }

  /** Sau khi đổi địa hình: vật đứng trên đất nhấp nhô theo, cây cỏ gốc nằm giữa lòng nước thì ẩn. Trả về true nếu có vật nhúc nhích (cần rebuild()). */
  settle(area) {
    this.flora.redo(area);
    const inside = (x, z, r = 0) => !area || (x > area.min.x - r && x < area.max.x + r && z > area.min.y - r && z < area.max.y + r);
    let moved = false;
    for (const o of this.objects) {
      if (!inside(o.x, o.z, o.pre.drape ? 24 * o.s : 0)) continue;
      const { y, pre, p } = o, was = this.grove.dirty;
      this.place(o);
      if (o.y !== y || o.p !== p || o.pre !== pre || !pre.inst) moved ||= o.y !== y || o.p !== p || !!pre.drape; else this.grove.dirty = was;      // cây đứng yên: khỏi xếp lại cả rừng
    }
    if (this.terrain.empty && !this.shifted?.size) return moved;
    for (const e of this.prefabs.ents.values()) if (e.sprite && inside(e.at.x, e.at.z)) this.seat(e);
    return moved;
  }
  /** Cây e đứng theo mặt đất chỗ nó. */
  seat(e) {
    const shifted = this.shifted ??= new Map(), M = new THREE.Matrix4();
    const p = e.parts[0];
    if (!p.im || this.prefabs.gone(e)) return;
    const s = this.terrain.sample(e.at.x, e.at.z), on = s && Math.abs(e.at.y - s.b) < 0.6;
    // gốc cây sát chân vách: nhích ra trước để vách không che mất thân
    const back = this.terrain.mesa.at(e.at.x, e.at.z - 0.4), foot = !!back && Math.abs(e.at.y - back.b) < 0.6 && back.y > (s?.y ?? back.b) + 0.5;
    if (!on && !foot && !shifted.has(e)) return;
    const base = shifted.get(e) ?? (p.im.getMatrixAt(p.i, M), M.clone());
    if (!on && !foot) { p.im.setMatrixAt(p.i, base); shifted.delete(e); } else {
      shifted.set(e, base);
      M.copy(base);
      if (foot) M.elements[14] += 0.55;
      if (on && s.wet) M.makeScale(0, 0, 0); else if (on) M.elements[13] += s.y - s.b;
      p.im.setMatrixAt(p.i, M);
    }
    p.im.instanceMatrix.needsUpdate = true;
  }

  /** Dựng lại va chạm (lúc có ai hỏi tới, xem bvh) và đèn của các vật đặt thêm. */
  rebuild() {
    this.grove.dirty = true;
    this.world.lights = this.world.lights.filter((l) => !l.placed);
    this.rev = (this.rev ?? 0) + 1;
    for (const o of this.objects) {
      if (o.n) continue;      // vật chặn đường: gates.js lo va chạm vì có lúc nó không có mặt
      for (const { n, p } of o.pre.lights) this.world.lights.push({ n, placed: true, pos: p.clone().applyMatrix4(o.obj.matrixWorld) });
    }
    this._bvh = undefined;
    this.flora.shade();
    this.host.gates?.veil();
  }
  /** Khối va chạm của các vật đặt thêm. Trong F2 hầu như không ai hỏi, nên sửa bản đồ liền tay không phải dựng lại mỗi lần. */
  get bvh() {
    if (this._bvh !== undefined) return this._bvh;
    const list = [];
    for (const o of this.objects) if (!o.n) for (const { n, M } of o.cols ?? o.pre.cols) list.push({ n, M: M.clone().premultiply(o.obj.matrixWorld) });
    const g = colliderGeometry(list, this.world.d.bin);
    return this._bvh = g ? new MeshBVH(g) : null;
  }

  // ------------------------------------------------------------ va chạm (physics.js hỏi)
  placedTop(x, z, top) {
    if (!this.bvh) return null;
    this.ray.origin.set(x, top, z);
    this.ray.direction.copy(this.down);
    return this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, 40)?.point.y ?? null;
  }
  /** Mặt cầu gỗ có sẵn trong rừng dưới điểm (x, z): độ cao, hoặc null. */
  span(x, z) {
    this.spans ??= this.physics.colliders.filter(({ n }) => /\/deck_walk\//.test(n.path)).map(({ n, M }) => ({ M, inv: M.clone().invert(), h: n.box.map((v) => v / 2) }));
    let best = null;
    for (const { M: { elements: m }, inv, h } of this.spans) {
      if (Math.hypot(x - m[12], z - m[14]) > h[0] + h[2]) continue;
      const v = new THREE.Vector3(x, m[13], z).applyMatrix4(inv);
      if (Math.abs(v.x) > h[0] || Math.abs(v.z) > h[2]) continue;
      const y = m[13] + (h[1] - (x - m[12]) * m[4] - (z - m[14]) * m[6]) / m[5];
      if (best === null || y > best) best = y;
    }
    return best;
  }
  /** Có nằm trên bậc thang gỗ có sẵn của làng không. */
  onStairs(x, z) { return this.world.d.levels.stairs.some(([t, o, w, , , L]) => { const a = x - t[0], b = z - t[1], along = a * o[0] + b * o[1]; return along > -0.05 && along < L + 0.3 && Math.abs(a * o[1] - b * o[0]) < w / 2 + 0.05; }); }
  groundAt(x, z, top, base) {
    const s = this.terrain.sample(x, z);
    let y = base;
    // đường tô chạm chân bậc thang: vẫn bước lên bậc chứ không đứng ở mặt đường bên dưới
    if (s && !s.hill && base !== null && base > s.y && this.onStairs(x, z)) return Math.max(base, this.placedTop(x, z, top) ?? base);
    // lòng sông đào lại dưới cầu có sẵn: người vẫn đi trên mặt cầu
    if (s && base !== null && base > s.y && Math.abs(base - (this.span(x, z) ?? 1e9)) < 0.05) return Math.max(base, this.placedTop(x, z, top) ?? base);
    // dưới khối đồi không có gì để đứng: ai lọt vào thì đưa lên mặt đồi
    if (s && (s.hill || s.y <= top) && (base === null || base < s.y || Math.abs(base - s.b) < 0.6)) y = s.y;
    const p = this.placedTop(x, z, top);
    return p !== null && (y === null || p > y) ? p : y;
  }
  blocked(x, z, y, h) {
    if (y < -30) return false;      // trong nhà, hầm (đặt sâu dưới lòng đất): mặt đất trên đầu không chắn lối
    const s = this.terrain.sample(x, z);
    if (!s || h > s.y + 0.05) return false;       // đang đứng trên cầu, trên vật
    if (s.wet) return true;                       // mép sàn cao cũng không bước hụt xuống nước
    if (y > s.y + 3) return false;
    // If the player is already on a steep riverbank slope or wet edge, allow climbing back out onto drier/flatter ground!
    const me = this.host?._player?.position;
    if (me && Math.hypot(x - me.x, z - me.z) < 1.2) {
      const cur = this.terrain.sample(me.x, me.z);
      if (cur && (cur.wet || cur.slope > 1.15) && s.y <= y + 0.65 && (s.slope < 1.15 || s.slope < cur.slope)) {
        return false;
      }
    }
    return s.y > y + 0.4 || (s.slope > 1.15 && s.y > y + 0.01);   // dốc đứng thì không leo được
  }
  /** Chỗ này của lòng suối cũ đã có cầu hoặc đã lấp đất chưa. */
  dry({ x, y, z }) {
    const s = this.terrain.sample(x, z), p = this.placedTop(x, z, y);
    if ((p !== null && p > y - 1.9) || Math.abs(y - (this.span(x, z) ?? 1e9)) < 1.9) return true;
    if (s) return !s.wet && s.y > s.b - 0.3;
    // sát chỗ suối cũ đã đào lại: khối chắn cũ nằm trên đất khô thì thôi, kẻo kẹt vào khe giữa nó và bờ mới
    if (![[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([a, b]) => this.terrain.sample(x + a, z + b))) return false;
    const o = this.terrain.origin(x, z, 0);
    return o.w === null && o.y !== null && o.y > -0.3;
  }
  touches(sphere) { return !!this.bvh?.intersectsSphere(sphere) || this.trunk(sphere); }
  wall(e) {
    if (!e.sprite || e.colIx.length || !TREE.test(e.sprite.tex)) return;
    const k = spot2(e.at);
    if (!this.trunks.has(k)) this.trunks.set(k, []);
    this.trunks.get(k).push(e);
  }
  /** Cây có sẵn mà bản nướng thiếu khối thân: chặn theo khoảng cách tới gốc. Ai đang đứng lọt trong thân (mở bản lưu cũ) thì vẫn bước ra được. */
  trunk({ center: c, radius }) {
    if (!this.trunks) {
      this.trunks = new Map();
      for (const e of this.prefabs.ents.values()) this.wall(e);
    }
    const R = TRUNK + radius, cx = Math.floor(c.x / 2), cz = Math.floor(c.z / 2), me = this.host._player.position;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const e of this.trunks.get(`${cx + i},${cz + j}`) ?? []) {
      const { x, y, z } = e.at;
      if (Math.hypot(x - c.x, z - c.z) < R && c.y > y - 0.5 && c.y < y + 3 && !this.prefabs.gone(e) && Math.hypot(x - me.x, z - me.z) > R && !this.terrain.sample(x, z)?.wet) return true;
    }
    return false;
  }

  // ------------------------------------------------------------ quái
  zoneOf(x, z) {
    const h = this.host;
    let best = 'village', bd = 1e9;
    for (const id of h.OUTDOOR_ZONES) {
      const o = h.ZONE_OFFSETS[id], c = h._area_center(id), e = h.EXTENTS[id];
      const d = Math.max(Math.abs(x - o.x - c.x) - e.x, Math.abs(z - o.z - c.y) - e.y);
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  clearMobs() {
    for (const m of this.mobs) this.unhire(m);
    this.mobs = [];
  }
  unhire(m) {
    if (!m.node) return;
    const list = this.host._side._enemies, i = list.findIndex((e) => e.node === m.node);
    if (i >= 0) list.splice(i, 1);
    m.node.queue_free();
    m.node = null;
  }
  /** Thả quái theo các điểm đã đặt. Mỗi con chỉ là một dòng ghi chỗ đứng; Kael tới gần (WAKE mét) mới dựng ra, đi xa (SLEEP) thì cất. */
  spawnMobs() {
    this.clearMobs();
    for (const s of this.spawns) for (let i = 0; i < s.n; i++) {
      const a = (i / s.n) * Math.PI * 2 + s.x, d = s.n > 1 ? s.r * (0.45 + 0.4 * ((i * 0.618) % 1)) : 0;
      this.mobs.push({ s, node: null, x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, dead: -1, shift: MOBS[s.k].shift });
    }
    this.shiftNow = true;
  }
  /** Dựng con quái m. Quái đánh theo khu Kael đang đứng (cur_zone), nên gắn nó vào khu đó. */
  hire(m) {
    const h = this.host, { s } = m, k = MOBS[s.k], zone = h._cur_zone, o = h.ZONE_OFFSETS[zone];
    const cfg = new Dict({ ...mobCfg(k), aggro: k.aggro, leash: s.r + (k.leash ?? 7), bounds: new Rect2(s.x - o.x - s.r - 7, s.z - o.z - s.r - 7, 2 * s.r + 14, 2 * s.r + 14) });
    m.node = h._side._spawn_enemy(zone, 'ed_' + s.k, cfg, new Vector3(m.x - o.x, s.y - o.y, m.z - o.z));
    m.node.died.connect(() => { m.dead = 0; });
  }
  update(dt) {
    const h = this.host, p = h._player.position, live = h._side.world, out = h.OUTDOOR_ZONES.includes(h._cur_zone), list = h._side._enemies;
    if (h.horses?.race) { for (const m of this.mobs) this.unhire(m); return; }      // đang đua: đường quang, không có quái
    for (const m of this.mobs) {
      const away = Math.hypot(m.x - p.x, m.z - p.z), on = !m.shift || (m.shift === 'night') === !!h._is_night;
      if (m.dead >= 0) m.dead += dt;
      if (!m.node) {
        if (out && on && away < WAKE && !(m.dead >= 0 && m.dead < RESPAWN) && (this.shiftNow || away > FAR || m.dead < 0) && !(m.s.l && quiet(m.s.l))) { m.dead = -1; this.hire(m); m.node.visible = true; } else continue;
      }
      const e = m.node, g = e.global_position, far = this.shiftNow || Math.hypot(g.x - p.x, g.z - p.z) > FAR;
      if (!out) continue;
      if (away > SLEEP || (far && !on) || (e.dead && m.s.l && quiet(m.s.l))) { this.unhire(m); continue; }
      if (e.dead) { if (on && m.dead > RESPAWN && far) { live._revive(e); m.dead = -1; } }
      const row = m.row?.node === e ? m.row : (m.row = list.find((q) => q.node === e));
      if (row) row.zone = h._cur_zone;
      const y = this.physics.groundAt(g.x, g.z, g.y, 1.2);
      if (y !== null) e.position.y += y - g.y;
    }
    this.shiftNow = false;
    this.mow.update(dt);
  }
}
export { WATER };
