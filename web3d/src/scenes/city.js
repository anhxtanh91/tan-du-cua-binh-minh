// Cảnh thành phố đứng riêng, chưa nối vào bản đồ lớn: cảng Aethelport (city.html) hoặc trấn Dawnlight (dawnlight.html). Nơi nào mở thì số liệu nằm trong city/site.js.
import * as THREE from 'three';
import { preload, shared } from '../materials.js';
import { applyLight, lightAt } from '../daylight.js';
import { Player } from '../player.js';
import { Q } from '../engine/game.js';
import { SurfSound } from '../engine/audio.js';
import { TexArray } from '../city/cityTex.js';
import { Batch, night } from '../city/batch.js';
import { WORLD, height, site } from '../city/site.js';
import { buildGround } from '../city/ground.js';
import { CityWorld } from '../city/nav.js';
import { Crowd, dir8 } from '../city/crowd.js';
import { CityHud } from '../city/cityHud.js';
import { townFx } from '../city/fx.js';
import { TREES } from '../city/trees.js';

const CLOCK = 2, N_LIGHTS = 8, UP = 7.2, BACK = 13.8, LOOK = [1.1, -1.5];       // máy quay so với Kael giống hệt cảnh ngoài trời của Chương 1 (peacehaven.js), nhân với mức gần xa
const SEE = 70;                              // nhìn xa bao nhiêu mét về phía bắc; xa hơn thì chìm trong sương
export class City {
  constructor(game, args = {}) {
    this.g = game; this.args = args;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.5, 600);
    this.minutes = (Number(Q.get('h')) || 9.5) * 60;
    this.zoom = this.zoomTo = Number(Q.get('zoom')) || 1;
  }
  async load() {
    this.tex = new TexArray();
    this.crowd = new Crowd();
    await Promise.all([preload(['anim8/kael.png']), this.tex.load([...TREES, ...(site.images ?? [])]), this.crowd.load(), site.load?.(), document.fonts?.ready]);
    const P = this.plan = site.makePlan(), b = this.batch = Object.assign(new Batch(this.scene, this.tex), { whole: site.whole });
    site.models(b, P);
    site.more?.(P, (h) => b.model(h.id).door * h.it.s);
    for (const it of P.items) b.add(it.id, it.x, it.z, it);
    b.build();
    this.world = new CityWorld(P);
    this.ground = await buildGround(this.scene, P);
  }
  /** Điểm đứng ngay trước cửa một căn nhà. */
  doorOf(h) { const m = this.batch.model(h.id); const k = h.it.s, u = m.door * k, v = Math.max(h.d / 2, h.ry ? 0 : m.box.max.z) + 0.55, c = Math.cos(h.ry), s = Math.sin(h.ry); return { x: h.x + u * c + v * s, z: h.z - u * s + v * c }; }
  start() {
    const g = this.g, s = this.scene, ui = g.ui, P = this.plan;
    g.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    g.renderer.toneMappingExposure = 1.62;
    this.buildLights();
    this.crowd.build(s, P, this.world, (h) => this.doorOf(h));
    this.crowd.settle(this.minutes); this.crowd.sunk = (x, z) => this.batch.sunk(x, z); this.jump = true;
    this.doors = P.marks.filter((h) => site.ABOUT[h.id]).map((h) => ({ ...this.doorOf(h), id: h.id }));
    const at = site.SPOTS[Q.get('at')] ?? site.start, k = this.world.near(Number(Q.get('x') ?? at[0]), Number(Q.get('z') ?? at[1])), [x, z] = this.world.at(k);
    this.player = new Player(s, this.world, x, z, g.keys);
    this.player.pos.y = height(x, z);
    // chỗ Kael bị thân tàu hay đồ vật che thì hiện bóng cậu, không khoét vật ra
    const m = this.player.mesh, ghost = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ map: m.material.map, alphaTest: 0.5, color: 0x86b4ff, transparent: true, opacity: 0.75, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    ghost.renderOrder = 6; m.add(ghost);
    this.focus = new THREE.Vector3(x, height(x, z), z);
    this.v = new THREE.Vector3();
    if (site.sea) this.surf = new SurfSound();
    this.buildFx();
    this.hud = new CityHud(ui, P, { travel: (a, b) => this.travel(a, b), setTime: (m) => this.setTime(m) });
    addEventListener('keydown', this.onKey = (e) => this.key(e));
    addEventListener('wheel', this.onWheel = (e) => { if (!this.hud.open) this.zoomTo = Math.min(2.8, Math.max(0.8, this.zoomTo * Math.exp(e.deltaY * 0.0009))); }, { passive: true });
    document.getElementById('ver')?.remove();
    ui.prologue = false;
    ui.setFlashback(false); ui.setVisible(true); ui.setVitalsVisible(false); ui.setBoss(null); ui.setObjective(''); ui.cinemaBars(false, 0.01); ui.el.toast.innerHTML = ''; ui.setHeadPrompt(null); ui.fadeTo(0, 1);
    this.chat = 4;
    ui.toast(site.hint);
    window.__city = this;
  }
  padMode() { return this.hud.open ? 'list' : 'walk'; }
  touchMode() { return this.hud.open ? 'off' : 'town'; }
  setTime(m) { this.minutes = m; this.crowd.settle(m); }
  travel(x, z) {
    const k = this.world.near(x, z);
    if (k < 0) { this.g.ui.toast('Chỗ này không đi vào được'); return false; }
    const [a, b] = this.world.at(k);
    this.player.pos.set(a, height(a, b), b); this.focus.copy(this.player.pos); this.seen = null; this.jump = true;
    return true;
  }
  key(e) {
    if (e.repeat || this.g.ui.busy) return;
    if (e.code === 'F2') { e.preventDefault(); this.g.ui.toast(site.F2); return; }
    if (e.code === 'KeyM' || (e.code === 'Escape' && this.hud.open)) { this.hud.toggle(!this.hud.open, this.player.pos, this.minutes, this.crowd.people); return; }
    if (e.code === 'KeyF' && this.near) { e.stopImmediatePropagation(); this.act(this.near); }
  }
  async act(n) {
    const ui = this.g.ui, p = this.player;
    if (n.door) { await ui.say([[site.NAMES[n.door.id], site.ABOUT[n.door.id]]]); return; }
    const q = n.who, T = site.TALK[q.talk];
    q.dir = dir8(p.pos.x - q.x, p.pos.z - q.z); p.dir = (q.dir + 4) % 8; q.moving = false;
    if (!T.say) { this.hud.say(q, T.bark[Math.floor(Math.random() * T.bark.length)]); return; }
    this.crowd.talking = q;
    // chọn chân dung hợp với bộ hình của người ấy
    const who = q.sheet === 'hanna' && !/phụ nữ|Quý bà|Ca nữ/.test(T.who) ? 'Người phụ nữ' : q.sheet === 'elder_f' ? 'Bà cụ' : T.who;
    await ui.say([[who, T.say[Math.floor(Math.random() * T.say.length)]]]);
    this.crowd.talking = null;
  }

  buildLights() {
    const s = this.scene;
    s.fog = this.fog = new THREE.FogExp2(0x888888, 0.01);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, h), 1.0); }',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(450, 24, 12), this.skyMat);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    this.amb = new THREE.AmbientLight(0xffffff, 1); this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a4a2a, 0.5); this.glow = { intensity: 0 };
    this.pool = Array.from({ length: N_LIGHTS }, () => new THREE.PointLight(0xffc878, 0, 8, 1.3));
    this.near1 = new THREE.PointLight(0xffdcae, 0, 6, 1.3);
    s.add(this.near1, this.sky, sun, sun.target, this.amb, this.hemi, ...this.pool);
  }
  buildFx() { Object.assign(this, townFx(this.scene, this.plan, this.batch)); this.air = site.air?.(this.scene); }

  update(dt, paused) {
    const { player: p, camera, focus, v } = this, u = this.g.post.uniforms, frozen = paused || this.hud.open;
    if (!paused) this.minutes = (this.minutes + (this.hud.open ? 0 : dt * CLOCK)) % 1440;
    this.zoom += (this.zoomTo - this.zoom) * Math.min(1, dt * 8);
    if (!frozen) p.update(dt, camera);
    const Z = this.zoom, w = Math.min(1, dt * 9 + (focus.distanceTo(p.pos) > 12 ? 1 : 0));
    focus.x += (p.pos.x - focus.x) * w; focus.z += (p.pos.z - focus.z) * w; focus.y += (p.pos.y - focus.y) * w;
    const look = v.set(THREE.MathUtils.clamp(focus.x, WORLD.x0 + 14, WORLD.x1 - 16), focus.y + 0.85, THREE.MathUtils.clamp(focus.z, WORLD.z0 + 34, WORLD.z1 - 14));
    camera.position.set(look.x, look.y + UP * Z, look.z + BACK * Z);
    camera.lookAt(look.x, look.y + LOOK[0], look.z + LOOK[1]);
    camera.updateMatrixWorld();
    this.light(look);
    // chỉ nạp lại vật khi máy quay đã dời đủ xa
    const cz = camera.position.z, half = Math.tan(THREE.MathUtils.degToRad(18)) * Math.max(1.2, camera.aspect), key = this.seen;
    if (!key || Math.hypot(key[0] - look.x, key[1] - look.z) > 1.2 || Math.abs(key[2] - Z) > 0.03) {
      this.seen = [look.x, look.z, Z];
      const far = look.z - SEE * Z, near = cz - 1.5;
      this.shown = this.batch.show(look.x, near, far, 7 * Z * half * 1.9 + 6, (SEE + BACK) * Z * half + 8);
    }
    const slope = (camera.position.y - p.pos.y) / (camera.position.z - p.pos.z), half2 = Math.tan(THREE.MathUtils.degToRad(18)) * camera.aspect * 1.1;
    this.batch.cutaway(frozen ? 0 : dt, p.pos, slope, (d) => (BACK * Z - d) * half2, this.jump); this.jump = false;
    this.crowd.update(frozen ? 0 : dt, this.minutes, look, camera, p);
    this.talk(frozen ? 0 : dt, frozen);
    this.hud.update(this.minutes, p.pos);
    const el = this.g.renderer.domElement, s = this.project(p.pos.x, p.pos.y + 0.85, p.pos.z);
    shared.uPlayerScr.value.set((s.nx * 0.5 + 0.5) * el.width, (s.ny * 0.5 + 0.5) * el.height);
    shared.uPlayerZ.value = p.pos.z; shared.uPlayerPos.value.copy(p.pos);
    // đứng trước công trình đáng ngắm thì hậu cảnh bớt nhoè để thấy rõ nét tạc
    const gaze = site.sight ? 1 - THREE.MathUtils.smoothstep(Math.hypot(p.pos.x - site.sight[0], p.pos.z - site.sight[1]), 13, 20) : 0;
    u.forest_depth.value = 0; u.dof_strength.value = (0.75 / Z) * (1 - 0.88 * gaze); u.vignette_strength.value = 0.26;
    this.smokeMat.uniforms.view.value.set(look.x, look.z);
    this.air?.(look, this.pools.visible ? this.pools.material.opacity / 0.17 : 0);
    this.surf?.set(site.sea.near(p.pos) * 0.8, 0.5 + 0.5 * Math.sin(this.g.time * 1.35));
  }
  /** Toạ độ màn hình của một điểm: theo khung giao diện 480 x 270 và theo khung hình chuẩn hoá. */
  project(x, y, z) {
    const q = (this.pv ??= new THREE.Vector3()).set(x, y, z).project(this.camera), ui = this.g.ui, k = ui.scale;
    return { nx: q.x, ny: q.y, x: ((q.x * 0.5 + 0.5) * innerWidth - (innerWidth - 480 * k) / 2) / k, y: ((0.5 - q.y * 0.5) * innerHeight - (innerHeight - 270 * k) / 2) / k };
  }
  talk(dt, frozen) {
    const p = this.player.pos, ui = this.g.ui;
    let n = null;
    if (!frozen) {
      const who = this.crowd.nearest(p.x, p.z, p.y), door = this.doors.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < 1.5);
      if (who) n = { who, x: who.x, y: who.y + (/girl|boy/.test(who.sheet) ? 1.5 : 1.95), z: who.z, text: 'Nói chuyện' }; else if (door) n = { door, x: door.x, y: height(door.x, door.z) + 2, z: door.z, text: site.NAMES[door.id] };
      if ((this.chat -= dt) <= 0) {
        // thỉnh thoảng một người gần đấy cất tiếng
        this.chat = 2.2 + Math.random() * 3;
        const l = this.crowd.people.filter((q) => !q.hidden && q.talk && Math.hypot(q.x - p.x, q.z - p.z) < 9 && !this.hud.says.some((s) => s.p === q) && q !== who), q = l[Math.floor(Math.random() * l.length)];
        if (q) { const b = site.TALK[q.talk].bark; this.hud.say(q, b[Math.floor(Math.random() * b.length)]); }
      }
    }
    this.near = n;
    if (n && !this.hud.says.some((s) => s.p === n.who)) { const s = this.project(n.x, n.y, n.z); ui.setHeadPrompt({ x: s.x, y: s.y }, n.text); } else ui.setHeadPrompt(null);
    this.hud.bubbles(dt, (x, y, z) => this.project(x, y, z));
  }
  light(at) {
    const d = lightAt(this.minutes, 0), { sun, amb, hemi, fog } = this, Z = this.zoom, dark = 1 - d.day;
    d.fog_d *= 0.75 / Math.max(1, Z * 0.8);
    applyLight(d, { sun, amb, hemi, fog, sky: this.skyMat, post: this.g.post, glow: this.glow, fogK: 0.8 });
    amb.intensity *= 1.3 + dark * 3.4; sun.intensity *= 1 + dark * 0.7;
    this.sky.position.copy(this.camera.position);
    const R = 24 * Z + 5, cam = sun.shadow.camera;
    if (Math.abs(cam.right - R) > 1) { Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 140 }); cam.updateProjectionMatrix(); }
    // bám theo ô bóng để bóng không rung khi máy quay trượt
    const q = (2 * R) / 2048 * 8;
    sun.target.position.set(Math.round(at.x / q) * q, 0, Math.round((at.z - 3 * Z) / q) * q);
    sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, -70);
    const h = this.minutes / 60, on = THREE.MathUtils.smoothstep(dark, 0.25, 0.8);
    // chập tối nhà nhà sáng đèn, khuya tắt dần, gần sáng lác đác
    night.uNight.value = on * (h > 21.5 ? Math.max(0.3, 0.8 - (h - 21.5) * 0.3) : h < 4 ? 0.22 : h < 7 ? 0.45 : 0.8);
    this.pools.material.opacity = on * 0.17; this.halo.material.opacity = on * 0.5; this.pools.visible = this.halo.visible = on > 0.01;
    this.smokeMat.uniforms.tone.value.copy(fog.color).lerp(new THREE.Color(1, 1, 1), 0.35 * d.day);
    if (!this.lampAt || Math.hypot(this.lampAt.x - at.x, this.lampAt.z - at.z) > 2) { this.lampAt = { x: at.x, z: at.z }; this.lit = [...this.plan.lamps].sort((a, b) => Math.hypot(a[0] - at.x, a[1] - at.z) - Math.hypot(b[0] - at.x, b[1] - at.z)).slice(0, N_LIGHTS); }
    this.pool.forEach((l, i) => { const [x, z, y, , col] = this.lit[i]; l.color.set(col ?? '#ffc070'); l.position.set(x, y - 0.3, z + 0.35); l.intensity = on * 3.4 * Math.PI; });
    // quầng sáng nhẹ quanh Kael để đêm vẫn thấy cậu
    const k = this.player.pos; this.near1.position.set(k.x, k.y + 1.7, k.z + 1.6); this.near1.intensity = dark * 1.5 * Math.PI;
  }
  dispose() {
    removeEventListener('keydown', this.onKey); removeEventListener('wheel', this.onWheel);
    this.surf?.stop(); this.hud?.dispose(); this.crowd?.dispose(); this.g.ui.setVitalsVisible(true);
    this.scene.traverse((o) => { o.geometry?.dispose(); });
  }
}
