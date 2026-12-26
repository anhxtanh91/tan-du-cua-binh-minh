// Rừng Dawnlight (đợt 1) đóng gói thành một cảnh của engine. Dùng tạm làm đích sau Mở đầu cho tới khi làng được chuyển xong.
import * as THREE from 'three';
import { preload, shared } from '../materials.js';
import { buildWoods, ANCHORS, RECT } from '../woods.js';
import { Player } from '../player.js';
import { KAEL_IMGS } from '../engine/kael.js';
import { lightAt, applyLight } from '../daylight.js';
import { Q } from '../engine/game.js';

const CLOCK_SPEED = 2.0;
const CAM_OFFSET = new THREE.Vector3(0, 7.2, 13.8);
const CAM_LOOK = new THREE.Vector3(0, 1.1, -1.5);
const IMAGES = [
  ...KAEL_IMGS, 'env/bush.png', 'env/fern.png', 'env/flower.png', 'env/rock.png', 'env/rock2.png', 'env/stone.png', 'env/sign.png',
  'hd2d/octo/pine_0.png', 'hd2d/octo/pine_1.png', 'hd2d/octo/pine_2.png', 'hd2d/octo/pine_3.png', 'hd2d/octo/grass_clump.png',
  'hd2d/octo/tower_ruin.png', 'hd2d/octo/patrol_corpse.png',
];

export class Woods {
  constructor(game, args = {}) {
    this.g = game;
    this.args = args;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.3, 400);
    this.minutes = Number(Q.get('t') ?? args.minutes ?? 450);
  }
  async load() { await preload(IMAGES); }
  start() {
    const g = this.g, s = this.scene;
    g.renderer.toneMapping = THREE.NoToneMapping;
    g.post.uniforms.focus_y.value = 0.56;
    g.post.uniforms.focus_band.value = 0.15;
    g.post.uniforms.dof_strength.value = 1.35;
    this.fog = new THREE.FogExp2(0x888888, 0.01);
    s.fog = this.fog;
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, h), 1.0); }',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), this.skyMat);
    s.add(this.sky);
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
    this.sun = sun;
    this.amb = new THREE.AmbientLight(0xffffff, 1);
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a4a2a, 0.5);
    s.add(this.amb, this.hemi);
    this.woods = buildWoods(s);
    const spawn = ANCHORS[Q.get('at') || this.args.at || 'village_spawn'] || ANCHORS.village_spawn;
    this.player = new Player(s, this.woods.world, Number(Q.get('x') ?? spawn.x - 2.0), Number(Q.get('z') ?? spawn.y), g.keys);
    this.glow = new THREE.PointLight(0xffda9c, 0, 4.6, 1.4);
    s.add(this.glow);
    this.focus = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
    addEventListener('keydown', this.onKey = (e) => { if (e.code === 'KeyT') this.minutes += 60; });
    const ui = g.ui;
    ui.setFlashback(false);
    ui.setName('Kael');
    ui.setVisible(true);
    ui.setBoss(null);
    ui.setObjective('');
    ui.cinemaBars(false, 0.01);
    ui.el.toast.innerHTML = '';
    ui.setHeadPrompt(null);
    ui.fadeTo(0, 1.2);
    ui.showRegion('Rừng Dawnlight');
  }
  update(dt) {
    const { player, camera, focus, tmp } = this;
    this.minutes += dt * CLOCK_SPEED;
    player.update(dt, camera);
    focus.set(
      Math.min(RECT.x1 - 5.5, Math.max(RECT.x0 + 5.5, player.pos.x)),
      player.pos.y * 0.6,
      Math.min(RECT.z1 - 6, Math.max(RECT.z0 + 7, player.pos.z)),
    );
    camera.position.copy(focus).add(CAM_OFFSET);
    camera.lookAt(tmp.copy(focus).add(CAM_LOOK));
    camera.updateMatrixWorld();
    this.sky.position.copy(camera.position);
    const d = lightAt(this.minutes);
    applyLight(d, { sun: this.sun, amb: this.amb, hemi: this.hemi, fog: this.fog, sky: this.skyMat, post: this.g.post, glow: this.glow });
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sun.userData.dir, -40);
    this.glow.position.copy(player.pos).add(tmp.set(0, 1.6, 1.3));
    for (const s of this.woods.shafts) s.uniforms.strength.value = d.day;
    tmp.copy(player.pos).add(new THREE.Vector3(0, 0.85, 0)).project(camera);
    const W = this.g.renderer.domElement.width, H = this.g.renderer.domElement.height;
    shared.uPlayerScr.value.set((tmp.x * 0.5 + 0.5) * W, (tmp.y * 0.5 + 0.5) * H);
    shared.uPlayerZ.value = player.pos.z;
    shared.uPlayerPos.value.copy(player.pos);
  }
  dispose() { removeEventListener('keydown', this.onKey); }
}
