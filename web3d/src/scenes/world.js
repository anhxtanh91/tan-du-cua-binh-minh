// Thế giới mở Chương 1: làng Peacehaven + 7 vùng ngoài trời, dựng từ dữ liệu nướng của bản Godot (bake.js).
import * as THREE from 'three';
import { preload, shared } from '../materials.js';
import { loadBake, BakedWorld } from '../bake.js';
import { Physics } from '../physics.js';
import { Player } from '../player.js';
import { lightAt, applyLight } from '../daylight.js';
import { Q } from '../engine/game.js';
import { Zoo, ANIMAL_SHEETS } from '../animals.js';

const CLOCK_SPEED = 2.0;
// như camera của peacehaven_3d.gd: Kael + (0, 7.635, 13.8), chúc xuống 21.74°, fov 36
const CAM_OFFSET = new THREE.Vector3(0, 7.635, 13.8);
const CAM_PITCH = THREE.MathUtils.degToRad(-21.737);
const N_LIGHTS = 8;
const SPAWNS = { village: [0, 0.06, 25.8], plaza: [0, 0.1, 6], woods: [-62, 0, -4] };

export class World {
  constructor(game, args = {}) {
    this.g = game;
    this.args = args;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.3, 500);
    this.minutes = Number(Q.get('t') ?? args.minutes ?? 540);
  }

  async load() {
    this.data = await loadBake();
    const paths = new Set(['anim8/kael.png', ...ANIMAL_SHEETS]);
    const add = (t) => { if (typeof t === 'string') paths.add(t.startsWith('gen/') ? '../bake/' + t : t); else if (t?.atlas) add(t.atlas); };
    for (const m of this.data.materials) { add(m.tex); add(m.emission_tex); for (const v of Object.values(m.params || {})) add(v); }
    for (const n of this.data.nodes) if (n.t === 'sprite') add(n.tex);
    await preload([...paths]).catch((e) => console.warn('preload', e));
  }

  start() {
    const g = this.g, s = this.scene;
    g.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    g.renderer.toneMappingExposure = Number(Q.get('exp') ?? 1.9);
    this.ambK = Number(Q.get('amb') ?? 1.3);
    g.post.uniforms.focus_y.value = 0.54;
    g.post.uniforms.focus_band.value = 0.16;
    g.post.uniforms.dof_strength.value = 0.92;
    g.post.uniforms.forest_depth.value = 0;
    this.fog = new THREE.FogExp2(0x888888, 0.01);
    s.fog = this.fog;
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, h), 1.0); }',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), this.skyMat);
    s.add(this.sky);
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
    this.sun = sun;
    this.amb = new THREE.AmbientLight(0xffffff, 1);
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a4a2a, 0.5);
    s.add(this.amb, this.hemi);
    this.world = new BakedWorld(this.data).build();
    // chỉ hiện các vùng ngoài trời; phòng trong nhà để sau
    const OUT = new Set(['', 'village', 'woods', 'grove', 'well', 'camp', 'wagon', 'cliff', 'den']);
    for (const [z, grp] of Object.entries(this.world.zones)) grp.visible = OUT.has(z);
    s.add(this.world.group);
    this.physics = new Physics(this.world.colliders.filter(({ n }) => OUT.has(n.zone) && n.body === 'StaticBody3D'), this.data.bin);
    this.outLights = this.world.lights.filter(({ n }) => OUT.has(n.zone));
    this.pool = [];
    for (let i = 0; i < N_LIGHTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 6, 1.4); s.add(l); this.pool.push(l); }
    const sp = SPAWNS[Q.get('at') || this.args.at || 'plaza'] || SPAWNS.plaza;
    const x = Number(Q.get('x') ?? sp[0]), z = Number(Q.get('z') ?? sp[2]);
    this.physics.curY = 5;
    const y0 = this.physics.groundAt(x, z, 20, 0) ?? 0;
    this.physics.curY = y0;
    this.player = new Player(s, this.physics, x, z, g.keys);
    this.player.pos.y = y0;
    const trees = this.world.occTrees.filter((o) => o.userData.node?.zone && o.userData.node.zone !== 'village')
      .map((o) => { const v = new THREE.Vector3().setFromMatrixPosition(o.matrix); return { x: v.x, z: v.z }; });
    if (!Q.has('nozoo')) this.zoo = new Zoo(s, this.physics, trees, this.data.zone_offsets);
    this.glow = new THREE.PointLight(0xffda9c, 0, 4.6, 1.4);
    s.add(this.glow);
    this.focus = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
    this.free = Q.has('fly');
    addEventListener('keydown', this.onKey = (e) => { if (e.code === 'KeyT') this.minutes += 60; });
    const ui = g.ui;
    ui.setFlashback(false);
    ui.setName('Kael');
    ui.setVisible(true);
    ui.setBoss(null);
    ui.setObjective('');
    ui.cinemaBars(false, 0.01);
    ui.el.toast.innerHTML = '';
    ui.fadeTo(0, 1.0);
  }

  update(dt) {
    const { player, camera, focus, tmp } = this;
    this.minutes += dt * CLOCK_SPEED;
    this.physics.curY = player.pos.y;
    player.update(dt, camera);
    if (this.zoo) { this.zoo.update(dt, player.pos, this.minutes); this.physics.curY = player.pos.y; }
    focus.copy(player.pos);
    camera.position.copy(focus).add(CAM_OFFSET);
    camera.rotation.set(CAM_PITCH, 0, 0);
    camera.updateMatrixWorld();
    this.sky.position.copy(camera.position);
    const forest = THREE.MathUtils.smoothstep(Math.hypot(player.pos.x, player.pos.z), 21, 48);
    const d = lightAt(this.minutes, forest);
    applyLight(d, { sun: this.sun, amb: this.amb, hemi: this.hemi, fog: this.fog, sky: this.skyMat, post: this.g.post, glow: this.glow, fogK: Number(Q.get('fog') ?? 0.8) });
    this.amb.intensity *= this.ambK;
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sun.userData.dir, -50);
    this.glow.position.copy(player.pos).add(tmp.set(0, 1.6, 1.3));
    // đèn: chỉ bật N đèn gần Kael nhất (three biên dịch lại shader khi số đèn đổi, nên dùng bể cố định)
    const lamp = d.night ? 1 : THREE.MathUtils.lerp(1, 0.25, d.day);
    const near = this.outLights.map((l) => [l, l.pos.distanceToSquared(player.pos)]).sort((a, b) => a[1] - b[1]).slice(0, N_LIGHTS);
    this.pool.forEach((pl, i) => {
      const it = near[i];
      if (!it) { pl.intensity = 0; return; }
      const n = it[0].n;
      pl.position.copy(it[0].pos);
      pl.color.setRGB(n.col[0], n.col[1], n.col[2], THREE.SRGBColorSpace);
      pl.distance = n.r;
      pl.decay = Math.max(1, (n.att ?? 1) * 1.3);
      pl.intensity = n.e * Math.PI * (n.n?.groups?.includes('outdoor_lanterns') ? lamp : 1);
    });
    for (const u of this.world.lanterns) u.burn.value = 1.4 * lamp;
    tmp.copy(player.pos).add(new THREE.Vector3(0, 0.85, 0)).project(camera);
    const W = this.g.renderer.domElement.width, H = this.g.renderer.domElement.height;
    shared.uPlayerScr.value.set((tmp.x * 0.5 + 0.5) * W, (tmp.y * 0.5 + 0.5) * H);
    shared.uPlayerZ.value = player.pos.z;
    shared.uPlayerPos.value.copy(player.pos);
    // sprite quay mặt về camera (billboard)
    this.world.group.traverse((o) => { if (o.userData.billboard && o.visible) { /* tĩnh: matrixAutoUpdate tắt */ } });
  }

  dispose() { removeEventListener('keydown', this.onKey); }
}
