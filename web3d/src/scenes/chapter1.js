import { ELDERS } from '../map/prefabs.js';
// Chương 1 — Peacehaven. Thế giới tĩnh dựng từ dữ liệu nướng của bản Godot (bake.js); dân làng, quái, nhiệm vụ,
// hội thoại do logic trong src/ch1 điều khiển (chuyển từ peacehaven_3d.gd và các file nhiệm vụ).
import * as THREE from 'three';
import { PEEP, follow } from '../engine/bend.js';
import { carpets, layAll } from '../map/carpet.js';
import { relief } from '../map/relief.js';
import { Summits } from '../map/summits.js';
import { ASSET_V, BASE, preload, shared, srgb } from '../materials.js';
import { loadBake, BakedWorld, isLimit } from '../bake.js';
import { Physics } from '../physics.js';
import { applyLight } from '../daylight.js';
import { Q } from '../engine/game.js';
import { Comic } from '../engine/comic.js';
import { DASH_CD } from '../engine/stamina.js';
import { setMirror } from '../engine/mirror.js';
import { loadSounds } from '../engine/audio.js';
import { Zoo, ANIMAL_SHEETS } from '../animals.js';
import { CollisionShape3D, Input, InputEventKey, InputEventMouseButton, manifest, syncTree, tree } from '../ch1/gd.js';
import { Water } from '../ch1/water.js';
import { CatchScene } from '../ch1/catchScene.js';
import { E_COOLDOWN, Q_COOLDOWN } from '../ch1/skills.js';
import { Ch1Host, SFX } from '../ch1/host.js';
import { hydrate } from '../ch1/hydrate.js';
import { Hud } from '../ch1/hud.js';
import { GS } from '../ch1/gameState.js';
import { SaveManager } from '../ch1/saveManager.js';
import { WitherView } from '../ch1/witherView.js';
import { loadMapData, mapKey, WorldMap } from '../map/worldMap.js';
import { RealmLife } from '../map/realmLife.js';
import { REALM_SHEETS, placeAt } from '../map/realm.js';
import { Graveyard } from '../map/graveyard.js';
import { LAND, buildFrontier, extendData } from '../map/frontier.js';
import { CELL, SOIL_TEX } from '../map/terrain.js';
import { SeaSound } from '../map/sea.js';
import { Weather } from '../map/weather.js';
import { Ambience } from '../map/ambience.js';
import { Towns } from '../map/townsite.js';
import { chartStep, closeUp, detailStep, drawChart } from '../map/chart.js';
import { Voyage } from '../sea/voyage.js';
import { Harbour } from '../sea/harbour.js';
import { Horses } from '../horse/horses.js';
import { GATE_SHEETS, Gates } from '../map/gates.js';
import { QuestMarks } from '../map/questMarks.js';
import { SHOT_IMG, Shots } from '../ch1/shots.js';
import { CH2_SHEETS, Chapter2 } from '../ch2/chapter2.js';
import { Gallery } from '../ch3/gallery.js';
import { CH3_SHEETS, Chapter3 } from '../ch3/chapter3.js';
import { CH4_SHEETS, Chapter4 } from '../ch4/chapter4.js';
import { CREW_SHEETS, Crew } from '../crew/crew.js';
import { DEER_IMGS } from '../ch3/companion.js';
import { HORSE_IMGS } from '../horse/sprite.js';
import { RIDER_SHEETS } from '../horse/data.js';
import { Editor } from '../editor/editor.js';

const N_LIGHTS = 8;
const AMBIENT = 1.3 * 1.05 * Math.PI;
const BOSS_ART = /^(boss_lyra|boss_guardian|boss_clara|boss_atk|boss_hd8)\//;
const WILD_BOSS_ATK = ['smith', 'vex', 'thrain', 'traitor', 'porter', 'wolf_silver', 'iron_guard'].map((n) => `boss_atk/${n}.png`);
const BOSS_HD8 = [
  'boss_lyra', 'boss_guardian', 'boss_clara',
  'gurk', 'sarn', 'brakk', 'harven', 'dorn', 'rang_bang', 'thuy_yeu', 'co_thu', 'ba_chua', 'thach_tuong', 'giap_rong', 'river_crab', 'queen', 'ke_an_ten',
].map((n) => `boss_hd8/${n}.png`);

const texList = (data) => {
  const paths = new Set([...ELDERS, 'anim8/kael.png', 'hd2d/kael_wake.png', 'hd2d/kael_sword.png', 'hd2d/kael_sword_run.png', 'hd2d/kael_guard.png', 'hd2d/refugee_corpse.png', 'hd2d/refugee_blood_pool.png', 'hd2d/beehive_2d.png', 'allies/lyra_bowl_side.png', 'allies/lyra_bowl_front.png', ...WILD_BOSS_ATK, ...BOSS_HD8, ...[...REALM_SHEETS, ...RIDER_SHEETS, ...CH2_SHEETS, ...CH3_SHEETS, ...CH4_SHEETS, ...CREW_SHEETS, ...GATE_SHEETS].map((n) => `anim8/${n}.png`), ...ANIMAL_SHEETS, ...HORSE_IMGS, ...DEER_IMGS, SHOT_IMG, ...SOIL_TEX]);
  const add = (t) => { if (typeof t === 'string') paths.add(t.startsWith('gen/') ? '../bake/' + t : t); else if (t?.atlas) add(t.atlas); };
  for (const m of data.materials) { add(m.tex); add(m.emission_tex); add(m.normal_tex); for (const v of Object.values(m.params || {})) add(v); }
  for (const n of data.nodes) if (n.t === 'sprite') add(n.tex);
  for (const n of data.snap.live) if (n.s) add(n.s.tex);
  const walk = (v) => { if (v && typeof v === 'object') { if ('$t' in v) add(v.$t); else Object.values(v).forEach(walk); } };
  walk(data.snap.refs);
  data.snap.objects.forEach((o) => walk(o.vars));
  return [...paths];
};

export class Chapter1 {
  /** args: {resume: tiếp tục từ bản lưu vừa nạp vào SaveManager, edit: vào thẳng chế độ xây dựng (không đụng bản lưu)}. */
  constructor(game, args = {}) {
    this.g = game;
    this.args = args;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.3, 500);
    tree.reset();
    GS.reset();
  }

  async load() {
    this.towns = new Towns();
    this.towns.plot();
    const [data, names, map] = await Promise.all([loadBake(), fetch(BASE + 'manifest.json' + ASSET_V, { cache: 'no-cache' }).then((r) => r.json()), loadMapData(), loadSounds(SFX)]);
    this.mapData = map;
    this.data = data;
    names.forEach((n) => manifest.add(n));
    const missing = [];
    await Promise.all(texList(data).map((p) => preload([p]).catch(() => missing.push(p))));
    if (missing.length) console.warn('thiếu ảnh', missing);
  }

  start() {
    const g = this.g, s = this.scene, ui = g.ui;
    g.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    g.renderer.toneMappingExposure = 1.9;
    this.buildLights();
    extendData(this.data);
    this.world = new BakedWorld(this.data).build({ live: true });
    s.add(this.world.group);
    this.physics = new Physics(this.world.colliders.filter(({ n }) => n.body === 'StaticBody3D' && !isLimit(n)), this.data.bin);
    this.comic = new Comic(this.camera);

    ui.prologue = false;
    document.getElementById('ver')?.remove();
    ui.setFlashback(false);
    ui.setVisible(true);
    ui.setObjective('');
    ui.cinemaBars(false, 0.01);
    ui.el.toast.innerHTML = '';

    const host = this.host = new Ch1Host({ scene: this.scene, game: g, camera: this.camera, post: g.post, physics: this.physics, ui, comic: this.comic });
    tree.root = host;
    const { colliders } = hydrate(host, this.data, this.world);
    for (const { node } of colliders) node.static_world = true;
    s.add(host._o3);
    host._hud = this.hud = new Hud(ui, host, { load: () => this.restart(), title: () => this.toTitle() });
    host.view = new WitherView(this.world, host);
    const fishing = this.fishing = host._side.river.fishing;
    fishing._el = fishing.panel.attach(ui.root);
    fishing.hide();
    host.add_child(fishing);

    this.map = host.map = new WorldMap(this.world, this.physics, host, this.mapData);
    const towns = this.towns;
    towns.start(this, this.map.towns);
    host.towns = this.physics.towns = towns;
    this.map.onTowns = (l) => { towns.settle(l); towns.sync(l); towns.dig(); };
    host.water = new Water(this.world, this.map.terrain, this.physics);
    this.coast = buildFrontier(this.world, CELL);
    this.surf = new SeaSound(this.map.terrain, LAND.x0, CELL);
    this.weather = new Weather(this);
    fishing.sky = () => this.weather.kind;
    fishing.stage = new CatchScene(host);
    fishing.hour = () => (((host._minutes / 60) % 24) + 24) % 24;
    this.editor = new Editor(this);
    this.realm = new RealmLife(this);
    this.harbour = new Harbour(this);
    this.horses = host.horses = new Horses(this);
    this.ch2 = new Chapter2(this); this.ch3 = new Chapter3(this); this.ch4 = new Chapter4(this); this.crew = new Crew(this);
    this.gates = new Gates(this); this.marks = new QuestMarks(this); this.shots = new Shots(this);
    this.graveyard = new Graveyard(host, this.map);
    this.summits = new Summits(this);
    this.ambience = new Ambience(this);

    const trees = this.world.occTrees.filter((o) => o.userData.node?.zone && o.userData.node.zone !== 'village')
      .map((o) => { const v = new THREE.Vector3().setFromMatrixPosition(o.matrix); return { x: v.x, z: v.z }; });
    if (!Q.has('nozoo')) this.zoo = new Zoo(s, this.physics, trees, this.data.zone_offsets);

    this.tmp = new THREE.Vector3();
    addEventListener('keydown', this.onKey = (e) => this.key(e));
    g.renderer.domElement.addEventListener('mousedown', this.onMouse = (e) => this.input(new InputEventMouseButton(e.button)));
    setMirror(g.renderer.domElement, false);
    window.__ch1 = this; this.save = SaveManager;
    this.save = SaveManager;
    SaveManager.frozen = !!(this.args.edit || this.args.view);
    host.begin(!!(this.args.resume || this.args.edit || this.args.view));
    this.map.stream(host._player.position);
    this.coast(this.map.terrain);
    if (!this.args.view) drawChart(this, mapKey);
    if (this.args.edit) this.openEditor(true); else if (this.args.view) this.gallery = new Gallery(this); else this.map.spawnMobs();
    // ảnh boss khá nặng và chỉ cần về sau: tải ngầm khi đã vào game
    setTimeout(() => preload([...manifest].filter((n) => BOSS_ART.test(n))).catch(() => {}), 4000);
  }

  buildLights() {
    const s = this.scene;
    this.fog = new THREE.FogExp2(0x888888, 0.01);
    s.fog = this.fog;
    s.background = new THREE.Color(0);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, h), 1.0); }',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), this.skyMat);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    sun.userData.dir = new THREE.Vector3(0, -1, 0);
    this.amb = new THREE.AmbientLight(0xffffff, 1);
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a4a2a, 0.5);
    this.glow = { intensity: 0 };
    // bể đèn cố định: three biên dịch lại shader mỗi khi số đèn đổi
    this.pool = Array.from({ length: N_LIGHTS }, () => new THREE.PointLight(0xffffff, 0, 6, 1.4));
    s.add(this.sky, sun, sun.target, this.amb, this.hemi, ...this.pool);
  }

  // ------------------------------------------------------------ đầu vào
  key(e) {
    if (this.editor.on) { this.editor.key(e); return; }
    const sea = this.harbour.voyage;       // đang lái tàu ngoài khơi (sea/voyage.js)
    if (sea && e.code === 'F2') { e.preventDefault(); this.g.ui.toast('Cập bến rồi ấn F2 để vào chế độ xây dựng'); return; }
    if (e.code === 'F2') { e.preventDefault(); if (!e.repeat) this.openEditor(); return; }
    if (this.hud.menu.key(e)) { e.preventDefault(); return; }
    if (e.repeat) return;
    if (sea) { if (!tree.paused && !this.hud.is_busy()) { if (e.code === 'Escape' || e.code === 'KeyM') this.hud.open_game_menu('map'); else if (e.code === 'KeyF') this.harbour.act(); } return; }
    const h = this.host, free = this.free();
    if (free && this.horses.race && (e.code === 'Escape' || e.code === 'KeyM')) return;      // đang đua thì không mở menu
    if (free && (e.code === 'Escape' || e.code === 'KeyM')) { this.hud.open_game_menu('map'); return; }
    if (e.code === 'KeyF' && h._side.fight_on) return;      // đang đánh nhau với nhân vật hay trùm nhiệm vụ thì không bắt chuyện, không ra khỏi phòng
    if (e.code === 'KeyF' && free && this.ch2.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.ch2.act(); return; }
    if (this.ch4.typed(e.code, free)) { e.stopImmediatePropagation(); return; }
    if (this.crew.typed(e.code, free)) { e.stopImmediatePropagation(); return; }
    if (this.ch3.typed(e.code, free)) { e.stopImmediatePropagation(); return; }
    if (e.code === 'KeyF' && free && this.gates.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.gates.act(); return; }
    if (e.code === 'KeyF' && free && this.harbour.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.harbour.act(); return; }
    if (free && this.horses.busy && this.horses.key(e.code)) { e.stopImmediatePropagation(); return; }
    if (e.code === 'KeyR' && free && h.OUTDOOR_ZONES.includes(h._cur_zone)) { this.horses.key(e.code); return; }
    if (e.code === 'KeyF' && free && this.horses.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.horses.act(); return; }
    if (e.code === 'KeyF' && free && !this.hud.head_prompt.visible && this.towns.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.towns.act(); return; }
    if (e.code === 'KeyF' && free && !this.hud.head_prompt.visible && this.summits.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.summits.act(); return; }
    if (e.code === 'KeyF' && free && !this.hud.head_prompt.visible && this.realm.near) { e.stopImmediatePropagation(); h._sheathe_sword?.(false); this.realm.act(); return; }
    if (e.code === 'KeyF' && free && !this.hud.head_prompt.visible && this.ch3.pal.near) { e.stopImmediatePropagation(); this.ch3.pal.act(); return; }
    this.input(new InputEventKey(e.code));
  }
  /** Bộ nút tay cầm hợp với việc đang làm (engine/gamepad.js). */
  padMode() {
    if (this.editor.on) return 'off';
    if (this.gallery) return this.gallery.listing ? 'list' : 'talk';
    const m = this.hud.menu;
    if (m.visible) return m.tab === 0 && !m.confirm ? 'map' : 'list';
    if (this.fishing.visible) return 'fish';
    if (tree.paused) return 'list';      // bảng ngựa, xưởng tàu, bản đồ biển gỗ
    return this.harbour.voyage ? 'sea' : this.ch3.battle.on || this.ch4.eater.on ? 'battle' : 'play';
  }
  /** Bộ nút của bản di động (engine/touch.js): chưa có kiếm, đang cưỡi ngựa, đang xem phim... thì chỉ hiện nút dùng được. */
  touchMode() {
    const m = this.padMode(), h = this.host, { horses } = this;
    if (this.gallery) return m === 'list' ? 'off' : 'film';
    if (m !== 'play' && m !== 'battle') return m;
    if (horses.taming) return 'tame';
    if (horses.race) return 'race';
    if (!this.free()) return 'none';
    return horses.riding.on ? 'ride' : !h._sword_picked ? 'walk' : m;
  }
  /** Còn phải chờ bao lâu mới dùng lại được: {nút: [giây còn lại, cả thảy]}. */
  touchWait() { const { skills: s, _p_dash_cd: d } = this.host; return { wave: [s.q_cd, Q_COOLDOWN], seal: [s.e_cd, E_COOLDOWN], dash: [d, DASH_CD] }; }
  touchDanger() { return (this.host._enemy_danger_t ?? 0) > 0; }
  /** Đang mở danh sách cảnh phim: khỏi vẽ cả bản đồ phía sau, để danh sách hiện ngay cả trên máy có card đồ hoạ yếu. */
  get still() { return !!this.gallery?.still; }
  free() { return !this.fishing.visible && !this.hud.is_busy() && !this.host._cinematic_lock && !tree.paused; }
  /** Những chỗ đứng khai trong mã mà F2 dời được (map/spots.js), gom từ mọi hệ thống. */
  places() { return [this.gates, this.ch2, this.ch3, this.ch4, this.crew, this.harbour, this.horses, this.realm, this.summits].flatMap((q) => q.places()); }
  /** Vào chế độ xây dựng; nhìn từ trên cao nên thành phố, đất ở xa phải có đủ trước đã. */
  async build() {
    if (this.waiting) return;
    this.waiting = true;
    this.map.terrain.clearHaze();
    if (!this.towns.ready) { const cover = await this.g.freeze(); try { await this.towns.finish(); } catch { /* thiếu một nơi vẫn xây được */ } cover.done(); }
    this.waiting = false;
    if (this.g.cur === this) this.editor.enter();
  }
  openEditor(now) {
    if (now) { this.build(); return; }
    const h = this.host, out = h.OUTDOOR_ZONES.includes(h._cur_zone);
    if (out && !h._cinematic_lock && !h._side.fight_on && !this.hud.is_busy() && !this.fishing.visible && !tree.paused) { if (this.horses.busy) { this.g.ui.toast('Xuống ngựa rồi ấn F2 để vào chế độ xây dựng'); return; } Voyage.field = null; this.build(); return; }
    // chưa vào truyện (đang xem mở đầu) thì mở thẳng làng để xây; đang chơi dở thì không bỏ ngang
    if (SaveManager.quest('MQ_01_ROTTING_PRAYER') === 'LOCKED' && !out) { this.g.edit(); return; }
    this.g.ui.toast(out ? 'Xong cảnh này rồi ấn F2 để vào chế độ xây dựng' : 'Ra ngoài trời rồi ấn F2 để vào chế độ xây dựng');
  }
  input(ev) {
    if (this.editor.on || this.harbour.voyage || this.horses.race || this.horses.taming) return;
    tree.handled = false;
    if (this.fishing.visible) this.fishing._input(ev);
    if (!tree.handled) this.host._unhandled_input(ev);
  }

  restart() {
    if (SaveManager.load_game()) this.g.go(Chapter1, { resume: true });
  }
  toTitle() {
    SaveManager.reset();
    this.g.go(this.g.scenes.prologue);
  }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt) {
    if (!this.editor.on && this.host.OUTDOOR_ZONES.includes(this.host._cur_zone)) { this.map.stream(this.host._player.position, 3); if (!this.harbour.voyage && !this.gallery) closeUp(this, this.host._player.position); }
    this.coast(this.map.terrain);
    this.map.terrain.clearHaze(3);      // cả khi ở trong nhà
    if (!this.editor.on && !this.harbour.voyage && !this.gallery) { chartStep(this); detailStep(this); }
    if (this.editor.on) { this.shots.update(false); this.editor.update(dt); return; }
    const h = this.host, p = h._player;
    Input.keys = this.g.keys;
    Input.mouse = this.g.mouse;
    this.syncBoxes();
    h.finisher.update(this.g.real);
    h.frame(dt);
    tree.step(dt);
    tree.sweep();
    h._cam._apply();
    h.finisher.frame();
    this.harbour.helm(tree.paused ? 0 : dt);
    const out = h.OUTDOOR_ZONES.includes(h._cur_zone), pos = this.pos ??= new THREE.Vector3();
    pos.set(p.position.x, p.position.y, p.position.z);
    this.summits.gaze(dt, pos, out);
    this.rise(dt, pos, out);
    this.level(out, dt, pos, 260);
    this.focus(pos);
    if (this.zoo) {
      this.zoo.group.visible = out;
      if (out && !tree.paused) this.zoo.update(dt, pos, h._minutes);
      this.physics.curY = pos.y;
    }
    if (!tree.paused) this.map.update(dt);
    this.weather.update(tree.paused ? 0 : dt, pos, out);
    this.surf.update(dt, pos, out);
    for (const [z, grp] of Object.entries(this.world.zones)) grp.visible = z === '' ? out : !!h._zone_roots[z]?.visible;
    const lights = syncTree(h, this.camera);
    this.towns.update(tree.paused ? 0 : dt, pos, h._minutes, out, !this.free());
    this.graveyard.update(dt);
    this.summits.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.realm.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.harbour.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.horses.update(tree.paused || this.harbour.voyage ? 0 : dt, pos, out && !this.harbour.voyage, !this.free());
    this.ch2.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.ch3.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.ch4.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.crew.update(tree.paused ? 0 : dt, pos, out, !this.free());
    this.gates.update(tree.paused || this.harbour.voyage ? 0 : dt, pos, out, !this.free());
    this.marks.update(tree.paused ? 0 : dt, pos, !out && !this.ch2.rooms[h._cur_zone] && !this.ch3.rooms[h._cur_zone] && !this.ch4.rooms[h._cur_zone] || !!this.harbour.voyage || !this.free());
    this.shots.update((out && !this.harbour.voyage) || this.ch3.battle.on);
    this.light(out, pos, lights);
    this.ambience.update(tree.paused ? 0 : dt, pos, out);
    h.view.update(dt, pos);
    this.comic.update(this.g.real);
    this.hud.update(dt);
    // việc ở xưởng tàu đứng trước nhãn câu cá: chỗ nào gần nước cũng câu được
    const ask = [this.ch2, this.ch4, this.crew, this.ch3, this.gates, this.harbour, this.horses, this.towns, this.summits, this.realm, this.ch3.pal].find((q) => q.near);
    if (ask && !h._side.fight_on && (ask === this.ch2 || ask === this.ch3 || ask === this.ch4 || ask === this.crew || ask === this.gates || ask === this.harbour || ask === this.horses || !this.hud.head_prompt.visible)) ask.prompt();
    const where = out && !this.harbour.voyage ? this.towns.region(pos) ?? placeAt(pos) : null;
    if (where && where !== this.where) this.g.ui.showRegion(where);
    this.where = where;
  }

  /** Cao thấp của mặt đất: chỉ ngoài trời mới có. Trải các tấm nền (carpet.js) quanh p, tầm r mét. */
  level(out, dt, p, r, fine = true) {
    if (relief.f) relief.at[1] = out ? 1 : 0;
    follow(this.camera, dt, this.editor.on || this.host._cinematic_lock || this.harbour.voyage ? null : p);
    if (out) layAll(p.x, p.z, r, fine);
  }

  /** Vách cao ngay phía nam Kael thì máy quay sẽ chui vào trong đất: ngẩng nó lên quanh cậu, vừa đủ để vượt qua mặt đất. */
  rise(dt, p, out) {
    const c = this.camera, dx = c.position.x - p.x, dy = c.position.y - p.y - 0.9, dz = c.position.z - p.z, L = Math.hypot(dy, dz), a0 = Math.atan2(dy, dz);
    let to = 0;
    if (out && relief.on && !this.host._cinematic_lock && !this.harbour.voyage) {
      const g = relief.h(p.x, p.z) - 0.9;
      const hid = (a) => { for (let t = 0.45; t < 1.05; t += 0.11) if (relief.h(p.x + dx * t, p.z + Math.cos(a) * L * t) - g > Math.sin(a) * L * t - 1.1) return true; return false; };
      while (to < 0.8 && hid(a0 + to)) to += 0.1;
    }
    this.up = (this.up ?? 0) + (to - (this.up ?? 0)) * Math.min(1, dt * (to > (this.up ?? 0) ? 5 : 1.6));
    if (this.up < 0.004) return;
    c.position.y = p.y + 0.9 + Math.sin(a0 + this.up) * L; c.position.z = p.z + Math.cos(a0 + this.up) * L; c.rotation.x -= this.up; c.updateMatrixWorld();
  }

  /** Khối va chạm bật/tắt được: cập nhật ma trận mỗi khung vì chúng có thể đang nghiêng / dịch chuyển. */
  syncBoxes() {
    const list = this.physics.boxes;
    list.length = 0;
    for (const c of CollisionShape3D.all) {
      if (c.disabled || !c.shape?.size) continue;
      const s = c.shape.size;
      list.push({ inv: c._world().invert(), half: { x: s.x / 2, y: s.y / 2, z: s.z / 2 } });
    }
    list.push(...this.harbour.boxes, ...((this.ch2.rooms[this.host._cur_zone] ?? this.ch3.rooms[this.host._cur_zone] ?? this.ch4.rooms[this.host._cur_zone])?.boxes ?? [...this.ch2.boxes, ...this.ch3.boxes, ...this.ch4.boxes, ...this.crew.boxes, ...this.gates.boxes]));
  }

  focus(pos) {
    this.camera.updateMatrixWorld();
    const v = this.tmp.set(pos.x, pos.y + 0.85, pos.z).project(this.camera), el = this.g.renderer.domElement;
    shared.uPlayerScr.value.set((v.x * 0.5 + 0.5) * el.width, (v.y * 0.5 + 0.5) * el.height);
    PEEP.uPeep.value.set([shared.uPlayerScr.value.x, shared.uPlayerScr.value.y, shared.uCutR.value * 1.1, 1]); PEEP.uPeepAt.value.set([relief.h(pos.x, pos.z), pos.z]);
    shared.uPlayerZ.value = pos.z;
    shared.uPlayerPos.value.copy(pos);
  }

  light(out, pos, dynamic) {
    const h = this.host, u = this.g.post.uniforms, { sun, amb, hemi, fog } = this;
    this.sky.visible = out;
    shared.uLitCap.value = out ? 99 : 0.5;
    this.scene.fog = fog;
    if (out && h.light) {
      const d = this.weather.tint(h.light), clear = 1 - 0.9 * this.weather.dark, f = THREE.MathUtils.smoothstep(Math.hypot(pos.x, pos.z), 21, 48);
      applyLight(d, { sun, amb, hemi, fog, sky: this.skyMat, post: this.g.post, glow: this.glow, fogK: 0.8 });
      amb.intensity *= 1.3;
      u.mote_intensity.value *= clear;
      this.sky.position.copy(this.camera.position); this.sky.scale.setScalar(this.camera.far / 500);
      this.scene.background.setRGB(0, 0, 0);
      // nắng vàng ban ngày, trăng xanh rất nhạt ban đêm (cộng sáng trong không gian tuyến tính nên đêm phải giảm mạnh)
      for (const { hue, a, mist } of this.world.airs) {
        const k = a * THREE.MathUtils.lerp(0.09, mist ? 0.72 : 1, d.day);
        hue.set(THREE.MathUtils.lerp(0.33, 1, d.day), THREE.MathUtils.lerp(0.58, 0.94, d.day), THREE.MathUtils.lerp(0.94, 0.78, d.day), k * clear);
      }
      for (const { m, a } of this.world.haze) m.opacity = a * THREE.MathUtils.lerp(0.07, 0.6, d.day) * clear;
      u.forest_depth.value = f;
      u.dof_strength.value = 0.92 + 0.28 * f;
      u.vignette_strength.value = 0.28 + 0.12 * f;
    } else {
      const env = h._world_env.environment, s = h._sun, c = env.ambient_light_color, r = s.rotation;
      sun.userData.dir.set(0, 0, -1).applyEuler(new THREE.Euler(r.x, r.y, r.z, 'YXZ'));
      sun.color.copy(srgb(s.light_color.r, s.light_color.g, s.light_color.b));
      sun.intensity = s.light_energy * Math.PI * 0.95;
      amb.color.copy(srgb(c.r, c.g, c.b));
      amb.intensity = env.ambient_light_energy * AMBIENT;
      hemi.intensity = 0;
      const k = env.fog_light_color;
      fog.color.copy(srgb(k.r, k.g, k.b));
      fog.density = env.fog_enabled ? env.fog_density * 0.8 : 0;
      u.forest_depth.value = 0;
      u.dof_strength.value = 0.3; // phòng nhỏ: Kael hay đứng sát mép dưới khung hình, đừng làm nhoè cậu
      u.vignette_strength.value = 0.2;
      this.scene.background.setRGB(0, 0, 0); // trong nhà: ngoài phòng đen tuyền
    }
    if (this.ch3.film.on) this.ch3.film.grade(u);      // tông màu, DOF và vignette theo từng cảnh phim Chương 3
    else if (this.ch4.film.on) this.ch4.film.grade(u);
    else if (this.crew.film.on) this.crew.film.grade(u);
    sun.target.position.copy(pos);
    sun.position.copy(pos).addScaledVector(sun.userData.dir, -50);
    if (out) { this.ch2.shade(fog, u); this.ch3.shade(fog, u); } else this.ch3.battle.shade(fog, u);
    this.harbour.voyage?.shade(sun, fog, u);

    const list = [];
    for (const l of this.world.lights) {
      if (l.off || l.n.live !== undefined || !(l.placed ? out : this.world.zones[l.n.zone]?.visible)) continue;
      const t = shared.uTime.value, a = l.pos.x * 3.1 + l.pos.z, flick = l.n.fire ? 0.9 + 0.12 * Math.sin(t * 9.3 + a) + 0.09 * Math.sin(t * 17.1 + a * 2.3) : 1;      // lửa bập bùng
      list.push([l.pos.distanceToSquared(pos) - l.n.r * l.n.r, l.pos, l.n.col, l.n.e * flick, l.n.r, l.n.att ?? 1]);
    }
    for (const o of dynamic) {
      const g = o.global_position, c = o.light_color, q = this.tmp.set(g.x, g.y, g.z);
      list.push([q.distanceToSquared(pos) - o.omni_range ** 2, q.clone(), [c.r, c.g, c.b], o.light_energy, o.omni_range, o.omni_attenuation]);
    }
    if (out && h.light) this.towns.light(list, pos, h.light.day, h._minutes, fog.color);
    if (h.light && this.harbour.voyage) list.push(...this.harbour.voyage.lamps(h.light.day));
    for (const q of [...this.ch3.film.lamps, ...this.ch4.film.lamps, ...this.crew.lamps()]) list.push([-1e6, q.pos, q.col, q.e * (0.93 + 0.07 * Math.sin(shared.uTime.value * 9.3)), q.r, 1]);
    list.sort((a, b) => a[0] - b[0]);
    this.pool.forEach((pl, i) => {
      const it = list[i];
      if (!it) { pl.intensity = 0; return; }
      const [, at, c, e, r, att] = it;
      pl.position.copy(at);
      pl.color.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
      pl.distance = r;
      pl.decay = Math.max(1, att * 1.3);
      pl.intensity = e * Math.PI;
    });
  }

  dispose() {
    this.host?.finisher.stop();
    this.editor?.dispose();
    this.towns?.dispose();
    this.realm?.dispose();
    this.harbour?.dispose();
    this.horses?.dispose();
    this.marks?.dispose(); this.shots?.dispose(); this.ch2?.dispose(); this.ch3?.dispose(); this.ch4?.dispose(); this.crew?.dispose();
    this.gates?.dispose();
    this.weather?.dispose(); this.ambience?.dispose();
    this.surf?.stop();
    SaveManager.frozen = false; this.gallery?.dispose();
    setMirror(this.g.renderer.domElement, false);
    removeEventListener('keydown', this.onKey);
    this.g.renderer.domElement.removeEventListener('mousedown', this.onMouse);
    this.hud?.dispose();
    this.fishing?._el?.remove();
    this.comic?.clear();
    this.comic?.layer.remove();
    const ui = this.g.ui;
    for (const k of ['hp', 'st']) ui.el[k].style.display = '';
    ui.el.region.style.opacity = 0;
    ui.el.toast.innerHTML = '';
    ui.el.fade.style.opacity = 1;
    ui.el.fade.style.background = '#050208';
    ui.el.flash.style.opacity = 0;
    tree.reset();
    this.scene.traverse((o) => { o.geometry?.dispose(); });
    this.g.renderer.renderLists.dispose();
    for (const c of [...carpets]) c.dispose();
    relief.clear();
  }
}
