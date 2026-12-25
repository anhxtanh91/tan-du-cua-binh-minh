// Mở đầu · Phế Tích Battlefield dưới chân Tháp Nhật Thực (500 năm trước) — chuyển từ scripts/hd2d/prologue_3d.gd.
// Tranh mở màn có lời dẫn -> cảnh cắt trong game (Aelion bắn tên, Thrain dậm búa, ??? hô xung trận) ->
// Đợt 1: 4 Quỷ Tro -> Đợt 2: 2 Quỷ Khiên Sắt -> Boss Quỷ Vương Malakor -> Malakor sáng rực rồi vỡ tung ->
// Tiên và Người Lùn hét lên -> trắng xoá -> Chương 1.
import * as THREE from 'three';
import { tex, preload, srgb } from '../materials.js';
import { SheetSprite, FrameSprite } from '../engine/sprite.js';
import { FX } from '../engine/fx.js';
import { Comic } from '../engine/comic.js';
import { Finisher } from '../engine/finisher.js';
import { loadSounds, play, Loop } from '../engine/audio.js';
import { buildKaelDiagonal } from '../engine/kaelDiag.js';
import { Q } from '../engine/game.js';
import { prefetchBake } from '../bake.js';
import { SaveManager } from '../ch1/saveManager.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const OPENING_TEXT = [
  ['Năm trăm năm trước... Chúa quỷ Malakor trỗi dậy từ vực sâu, mang theo quyền năng hắc ám và tham vọng nuốt chửng cả lục địa Aethelgard.'],
  ['Binh đoàn của hắn tràn qua như cơn bão lửa, nghiền nát từng pháo đài, thiêu rụi mọi thành trì.', 'Chỉ trong chớp mắt, bình yên sụp đổ thành tro bụi.'],
  ['Khi thế giới tưởng chừng đã chìm sâu vào tuyệt vọng... một vị anh hùng đã đứng lên.', 'Anh hiệu triệu những linh hồn còn sót lại, lập nên Liên Minh Các Dân Tộc Tự Do Aethelgard.'],
  ['Họ cùng nhau phản công, đẩy lùi binh đoàn bóng tối về tận sào huyệt của hắn.'],
  ['Và tại mảnh đất này... một trận huyết chiến ác liệt nhất trong lịch sử đã nổ ra.'],
];
const PAINTINGS = ['cutscene/rise.jpg', 'cutscene/siege.jpg', 'cutscene/alliance.jpg', 'cutscene/cs01_eclipse_tower.jpg', 'cutscene/cs02_four_allies.jpg'];
const MALAKOR = Array.from({ length: 24 }, (_, i) => `boss_hd/f${String(i + 1).padStart(2, '0')}.png`);
const AEL_IDLE = [0, 1, 2, 3].map((i) => `allies/aelion_idle_${i}.png`);
const AEL_SHOOT = [0, 1, 2, 3].map((i) => `allies/aelion_shoot_${i}.png`);
const THR_IDLE = [0, 1, 2, 3].map((i) => `allies/thrain_idle_${i}.png`);
const THR_SLAM = [0, 1, 2, 3].map((i) => `allies/thrain_slam_${i}.png`);
const SND = {
  drip: 'audio/drip.wav', drone: 'audio/prologue_drone.wav', heart: 'audio/prologue_heart.wav',
  horn: 'audio/prologue_horn.wav', clang: 'audio/prologue_clang.wav', hiss: 'audio/prologue_hiss.wav', glitch: 'audio/prologue_glitch.wav',
};
// Vật cản trên mặt đất (hộp xz): mỏm đá Aelion, cột vòm Thrain, chân 6 cột đuốc
const SOLIDS = [
  [-5.8, -0.8, 2.8, 2.6], [-6.2, 0.7, 2.0, 1.4], [4.9, -1.6, 0.85, 0.85], [7.1, -1.6, 0.85, 0.85],
  [-7.6, -4.8, 1.42, 1.42], [-3.8, -5.2, 1.42, 1.42], [3.8, -5.2, 1.42, 1.42], [7.6, -4.8, 1.42, 1.42], [-8.2, 2.8, 1.42, 1.42], [8.2, 2.8, 1.42, 1.42],
];

export class Prologue {
  constructor(game) {
    this.g = game;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.2, 140);
    this.stage = 0; // 0 mở màn, 1 đợt 1, 2 đợt 2, 3 boss, 5 kết
    this.lock = true;
    this.t = 0;
    this.camTarget = V3(0, 1, 0.8);
    this.camOffset = V3(0, 5.2, 13.8);
    this.camLook = V3(0, 1.75, -2.4);
    this.shakeAmp = 0; this.shakeT = 0;
    this.enemies = [];
    this.frags = [];
    this.torches = [];
    this.accent = [];
    this.p = {
      hp: 120, maxHp: 120, st: 100, maxSt: 100, dir: 4, face: new THREE.Vector2(0, -1), faceLeft: false, animT: 0, moving: false, sprint: false,
      atkCd: 0, combo: 0, comboReset: 0, dashT: 0, dashCd: 0, dashDir: new THREE.Vector2(), parryT: 0, guard: false, hurtT: 0, ghostCd: 0,
      slashT: 0, slashRow: 1, strikeDir: 0, vel: new THREE.Vector2(),
    };
    this.m = { hp: 480, maxHp: 480, state: 'dormant', stT: 0, hurtT: 0, slamCd: 5.5, chargeCd: 4.2, chargeDir: V3(0, 0, 0) };
    this.ael = { shooting: false, cd: 2.0 };
    this.thr = { home: V3(1.0, 0, -0.9), busy: false, cd: 1.6 };
  }

  async load() {
    const imgs = [
      'anim8/kael.png', 'hd2d/kael_actions.png', 'hd2d/thrall_combat.png', 'hd2d/guard_combat.png', 'hd2d/arrow_light.png',
      'hd2d/fx/torch_flame_px.png', 'hd2d/fire_halo.png', 'hd2d/slash_hero.png', 'hd2d/slash_crimson.png', 'hd2d/slash_void.png',
      'hd2d/hit_starburst.png', 'hd2d/cobble.png', 'env/ground_void.png', 'hd2d/wall_stone.png', 'hd2d/rift_fissure.png',
      'hd2d/mountain_backdrop.png', 'world/tower_dark.png', 'world/dark_spire.png', 'hd2d/eclipse_corona.png',
      ...MALAKOR, ...AEL_IDLE, ...AEL_SHOOT, ...THR_IDLE, ...THR_SLAM, ...PAINTINGS,
    ];
    await Promise.all([preload(imgs), loadSounds(Object.values(SND))]);
    this.diag = buildKaelDiagonal(tex('anim8/kael.png').image);
  }

  // ------------------------------------------------------------------ dựng cảnh
  start() {
    const g = this.g;
    g.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    g.renderer.toneMappingExposure = Number(Q.get('exp') ?? 2.0);
    const u = g.post.uniforms;
    Object.assign(u.focus_y, { value: 0.54 }); u.focus_band.value = 0.16; u.dof_strength.value = 0.92; u.bloom_threshold.value = 0.84;
    u.vignette_strength.value = 0.28; u.warmth.value = 0.08; u.bloom_strength.value = 0.2; u.mote_intensity.value = 0.55;
    u.grade_tint.value.set(1.06, 0.92, 0.96); u.forest_depth.value = 0;
    this.buildEnv();
    this.buildBattlefield();
    this.buildActors();
    this.fx = new FX(this.scene, this.camera, 5);
    this.comic = new Comic(this.camera);
    this.finisher = this.makeFinisher();
    this.drone = new Loop(SND.drone, -8);
    this.heart = new Loop(SND.heart, -6);
    const ui = g.ui;
    ui.prologue = true;
    ui.setFlashback(true);
    ui.setName('???');
    ui.setVisible(false);
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.onDone = () => { SaveManager.reset(); return g.go(g.scenes.chapter1); };
    if (Q.has('stage')) this.debugStage(Number(Q.get('stage'))); else this.run().catch((e) => console.error('run', e.message, e.stack));
  }

  sfx(k, db = -4, pitch = 1) { play(SND[k], db, pitch); }

  mat(path, rep, tint, rough = true) {
    const t = tex(path).clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
    return new THREE.MeshLambertMaterial({ map: t, color: srgb(...tint) });
  }

  box(pos, size, mat, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    m.position.copy(pos);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  buildEnv() {
    const s = this.scene;
    s.fog = new THREE.FogExp2(srgb(0.42, 0.16, 0.22), 0.011 * 1.2);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: srgb(0.10, 0.05, 0.14) }, hor: { value: srgb(0.54, 0.20, 0.18) }, bot: { value: srgb(0.08, 0.04, 0.07) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, hor, bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(hor, top, clamp(h*2.0,0.0,1.0)) : mix(hor*0.6, bot, clamp(-h*3.0,0.0,1.0)); gl_FragColor = vec4(c,1.0); }',
    }));
    s.add(sky);
    this.sky = sky;
    s.add(new THREE.AmbientLight(srgb(0.46, 0.28, 0.34), 0.42 * Math.PI * Number(Q.get('amb') ?? 2.5)));
    const sun = new THREE.DirectionalLight(srgb(1.0, 0.62, 0.46), 1.02 * Math.PI);
    const e = new THREE.Euler(THREE.MathUtils.degToRad(-32), THREE.MathUtils.degToRad(-28), 0, 'YXZ');
    const dir = V3(0, 0, -1).applyEuler(e);
    sun.position.copy(dir).multiplyScalar(-30);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    s.add(sun, sun.target);
  }

  buildBattlefield() {
    const floor = this.mat('hd2d/cobble.png', [11, 9], [0.42, 0.34, 0.36]);
    const outer = this.mat('env/ground_void.png', [18, 14], [0.32, 0.22, 0.26]);
    const basalt = this.mat('hd2d/wall_stone.png', [3, 1.2], [0.34, 0.28, 0.32]);
    const obs = new THREE.MeshLambertMaterial({ color: srgb(0.10, 0.07, 0.13) });
    this.box(V3(0, -0.55, -4), [64, 0.5, 52], outer, false);
    this.box(V3(0, -0.25, 0), [18.5, 0.5, 13], floor, true);
    this.box(V3(-5.8, 0.35, -0.8), [2.8, 0.72, 2.6], basalt);
    this.box(V3(-6.2, 0.18, 0.7), [2.0, 0.36, 1.4], basalt);
    this.box(V3(4.9, 1.4, -1.6), [0.85, 2.8, 0.85], basalt);
    this.box(V3(7.1, 1.1, -1.6), [0.85, 2.2, 0.85], basalt);
    this.box(V3(5.6, 2.75, -1.6), [2.2, 0.45, 0.95], basalt);
    const col = this.mat('hd2d/wall_stone.png', [1.5, 6.5], [0.38, 0.30, 0.34]);
    const iron = new THREE.MeshLambertMaterial({ color: srgb(0.14, 0.12, 0.16) });
    for (const [p, o] of [[[-7.6, -4.8], [0, 0.72]], [[-3.8, -5.2], [0, 0.72]], [[3.8, -5.2], [0, 0.72]], [[7.6, -4.8], [0, 0.72]], [[-8.2, 2.8], [0.72, 0.15]], [[8.2, 2.8], [-0.72, 0.15]]]) {
      this.torchColumn(V3(p[0], 0, p[1]), V3(o[0], 0, o[1]), col, basalt, iron);
    }
    // Khe Nứt cân bằng phát sáng
    const rift = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.35), new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { tex: { value: tex('hd2d/rift_fissure.png') }, uTime: this.g.post.uniforms.uTime },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tex; uniform float uTime; varying vec2 vUv;
        void main(){
          vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
          vec4 t = texture2D(tex, vUv);
          if (t.a < 0.08) discard;
          float mag = max(t.r - t.g, 0.0);
          float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + uv.x * 14.0 - sin(uTime * 1.4 + uv.y * 8.0));
          vec3 col = t.rgb;
          if (mag > 0.16) {
            float ember = smoothstep(0.62, 0.96, sin(uv.x * 22.0 - uTime * 2.8) * 0.5 + 0.5);
            col = mix(vec3(0.42, 0.10, 0.62), vec3(0.88, 0.34, 0.24), ember * 0.55) * pulse * 1.15;
          } else col *= 0.85;
          gl_FragColor = vec4(col, t.a);
          #include <colorspace_fragment>
        }`,
    }));
    rift.material.uniforms.tex.value.colorSpace = THREE.SRGBColorSpace;
    rift.position.set(-1.35, 0.025, -1.55);
    rift.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(-24));
    this.scene.add(rift);
    for (const [p, c, e, r] of [[[-5.8, 2.2, -0.6], [1.0, 0.88, 0.48], 1.6, 6], [[5.8, 2.0, -0.4], [1.0, 0.52, 0.22], 1.6, 6], [[-1.8, 0.7, -1.6], [0.68, 0.22, 0.85], 1.35, 6], [[0, 2.2, -2.8], [0.75, 0.30, 1.0], 1.65, 7.5]]) {
      const l = new THREE.PointLight(srgb(...c), e * Math.PI, r, 1.2);
      l.position.set(...p);
      this.scene.add(l);
      this.accent.push(l);
    }
    // tàn tích đá bazan tiền cảnh (mờ nhoè do tilt-shift)
    this.box(V3(-6.4, 0.55, 7.2), [5.6, 1.5, 1.1], obs, false);
    this.box(V3(6.6, 0.5, 7.2), [5.2, 1.4, 1.1], obs, false);
    this.box(V3(-4.2, 1.4, 7.3), [1.1, 0.7, 0.9], obs, false);
    this.box(V3(4.4, 1.3, 7.3), [1.2, 0.6, 0.9], obs, false);
    // hậu cảnh: núi lửa, Tháp Đen, các ngọn tháp nhọn, Nhật thực
    for (const mx of [-24, 0, 24]) {
      const m = new SheetSprite('hd2d/mountain_backdrop.png', { px: 0.075, offsetY: 0, shaded: false, shadow: false });
      m.tint(...srgbArr(0.24, 0.12, 0.18));
      m.root.position.set(mx, 6.4, -25);
      this.scene.add(m.root);
    }
    this.box(V3(0, 2.3, -18.5), [3.2, 5.2, 2.8], obs, false);
    this.box(V3(-1.35, 5.3, -18.5), [0.62, 1.35, 0.72], obs, false);
    this.box(V3(1.35, 5.3, -18.5), [0.62, 1.35, 0.72], obs, false);
    for (const hx of [-1.35, 1.35]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.42, 1.6, 6), obs);
      sp.position.set(hx, 6.75, -18.5);
      this.scene.add(sp);
    }
    for (const [path, x, z, px, tint] of [['world/tower_dark.png', -9.2, -16, 0.082, [0.62, 0.38, 0.48]], ['world/dark_spire.png', 9.4, -16.2, 0.09, [0.64, 0.40, 0.50]]]) {
      const sp = new SheetSprite(path, { px, offsetY: tex(path).image.height * 0.48, shadow: false });
      sp.tint(...srgbArr(...tint));
      sp.root.position.set(x, 0, z);
      this.scene.add(sp.root);
    }
    const ecl = new THREE.Mesh(new THREE.PlaneGeometry(512 * 0.0155, 512 * 0.0155), new THREE.MeshBasicMaterial({ map: tex('hd2d/eclipse_corona.png'), transparent: true, depthWrite: false, fog: false }));
    ecl.material.map.magFilter = THREE.LinearFilter;
    ecl.position.set(0, 7.65, -21.5);
    ecl.renderOrder = -5;
    this.scene.add(ecl);
  }

  torchColumn(pos, off, colMat, trim, iron) {
    const g = new THREE.Group();
    g.position.copy(pos);
    this.scene.add(g);
    const add = (p, s, m, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...s), m); b.position.copy(p); b.castShadow = shadow; b.receiveShadow = true; g.add(b); };
    add(V3(0, 0.35, 0), [1.42, 0.7, 1.42], trim);
    add(V3(0, 7.6, 0), [1.06, 14.5, 1.06], colMat);
    add(V3(0, 2.35, 0), [1.24, 0.28, 1.24], trim, false);
    add(V3(0, 5.25, 0), [1.24, 0.3, 1.24], trim, false);
    const tb = V3(off.x, 2.85, off.z);
    add(tb.clone().multiply(V3(0.62, 1, 0.62)), [0.24, 0.14, 0.44], iron, false);
    add(tb.clone().add(V3(0, 0.12, 0)), [0.18, 0.42, 0.18], iron, false);
    add(tb.clone().add(V3(0, 0.36, 0)), [0.36, 0.18, 0.36], iron, false);
    add(tb.clone().add(V3(0, 0.46, 0)), [0.26, 0.1, 0.26], new THREE.MeshBasicMaterial({ color: srgb(1.0, 0.55, 0.2) }), false);
    const fp = tb.clone().add(V3(0, 0.48, 0));
    const fl = new SheetSprite('hd2d/fx/torch_flame_px.png', { hf: 8, px: 0.024, offsetY: 26, shaded: false, shadow: false, billboard: true });
    fl.tint(1.2, 1.12, 1.0);
    fl.root.position.copy(fp);
    fl.mesh.renderOrder = 3;
    g.add(fl.root);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(256 * 0.0145, 256 * 0.0145), new THREE.MeshBasicMaterial({
      map: tex('hd2d/fire_halo.png'), color: srgb(1.0, 0.65, 0.24), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.position.copy(fp).add(V3(0, 0.58, 0.04));
    halo.renderOrder = 2;
    g.add(halo);
    const l = new THREE.PointLight(srgb(1.0, 0.52, 0.16), 1.95 * Math.PI, 8.4, 1.25);
    l.position.copy(fp).add(V3(0, 0.65, 0.28));
    g.add(l);
    this.torches.push({ fl, halo, l, top: pos.clone().add(fp).add(V3(0, 0.72, 0)), ph: this.torches.length * 1.37 });
  }

  buildActors() {
    const P = this.p;
    this.player = V3(0, 0, 3.2);
    this.kael = new SheetSprite('anim8/kael.png', { hf: 12, vf: 16, px: 0.027, offsetY: 28 });
    this.kael.frame(0, 4);
    this.scene.add(this.kael.root);
    P.dir = 4;
    this.aelion = new FrameSprite([...AEL_IDLE, ...AEL_SHOOT], { px: 0.028, offsetY: 28 });
    this.aelion.root.position.set(-5.8, 0.72, -0.8);
    this.scene.add(this.aelion.root);
    this.thrain = new FrameSprite([...THR_IDLE, ...THR_SLAM], { px: 0.027, offsetY: 28 });
    this.thrain.setFlip(true);
    this.thrain.root.position.copy(this.thr.home);
    this.scene.add(this.thrain.root);
    this.malakor = new FrameSprite(MALAKOR, { px: 0.038, offsetY: 34 });
    this.malakor.root.position.set(0, 0, -2.6);
    this.scene.add(this.malakor.root);
    this.chest = new THREE.PointLight(srgb(1.0, 0.96, 0.88), 0, 16, 1.2);
    this.chest.position.set(0, 1.6, 0.6);
    this.malakor.root.add(this.chest);
    this.mBar = this.hpBar(this.malakor.root, 2.85, 1.85, [0.78, 0.30, 1.0]);
    this.mBar.root.visible = false;
  }

  hpBar(parent, y, w, col) {
    const root = new THREE.Group();
    root.position.y = y;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.08, 0.16), new THREE.MeshBasicMaterial({ color: srgb(0.06, 0.05, 0.09), transparent: true, opacity: 0.9, depthTest: false }));
    const fillG = new THREE.PlaneGeometry(w, 0.1).translate(w / 2, 0, 0);
    const fill = new THREE.Mesh(fillG, new THREE.MeshBasicMaterial({ color: srgb(...col), depthTest: false }));
    fill.position.set(-w / 2, 0, 0.01);
    bg.renderOrder = 8; fill.renderOrder = 9;
    root.add(bg, fill);
    parent.add(root);
    return { root, fill };
  }
  setBar(bar, f) { bar.fill.scale.x = Math.max(0.001, clamp(f, 0, 1)); bar.fill.visible = f > 0.001; }

  // ------------------------------------------------------------------ kịch bản
  say(lines) { return this.g.ui.say(lines); }
  toast(t) { this.g.ui.toast(t); }
  shake(a, d) { this.shakeAmp = Math.max(this.shakeAmp, a); this.shakeT = Math.max(this.shakeT, d); }
  shot(focus, dur) { return this.g.tween(this, 'camTarget', focus.clone().sub(this.camLook), dur, 'sine'); }

  async run() {
    const g = this.g, ui = g.ui;
    this.lock = true;
    this.drone.play();
    if (!this.skipPaint) await this.paintings(); else this.g.ui.el.fade.style.opacity = 1;
    this.heart.play();
    this.sfx('horn', -3);
    this.camTarget = this.malakor.root.position.clone().add(V3(0, 1.6, 0)).sub(this.camLook);
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    await ui.cinemaBars(true, 0.25);
    await ui.fadeTo(0, 0.75);
    await this.shot(V3(0, 1.25, -0.4), 1.8);
    ui.setVisible(true);
    this.toast('500 năm trước  ·  Tháp Black Tower');
    this.spawnWave1(true);
    this.sfx('hiss', -4);
    this.shake(0.25, 0.4);
    await g.wait(0.5);
    await this.shot(this.aelion.root.position.clone().add(V3(1.2, 1.0, -0.35)), 0.86);
    await this.aelionFire(true);
    await this.say([['Cung thủ Tiên Tộc', 'Bọn chúng đông quá!']]);
    await this.shot(this.thrain.root.position.clone().add(V3(-1.0, 1.0, -0.35)), 1.05);
    await this.thrainCineSlam();
    await this.say([['Chiến binh Người Lùn', 'Cố gắng trụ vững!']]);
    await this.shot(this.player.clone().add(V3(0, 1.0, -0.35)), 0.82);
    this.p.combo = 3;
    this.triggerSlash();
    this.fx.slash(this.player, new THREE.Vector2(0.25, -1), 'hd2d/slash_hero.png', [1.45, 1.32, 0.95, 1], 3.4, -22, 26, [1.0, 0.88, 0.48]);
    this.fx.burst(this.player.clone().add(V3(0.4, 1.05, -0.6)), [1.3, 1.15, 0.75, 1], 1.9, [1.0, 0.86, 0.42], 8);
    this.sfx('horn', -5, 1.12);
    await g.wait(0.32);
    await this.say([['???', 'Xông lên nào!']]);
    this.shot(this.player.clone().add(V3(0, 1.45, -2.4)), 0.55);
    await ui.cinemaBars(false, 0.55);
    this.stage = 1;
    this.p.combo = 0;
    this.lock = false;
    for (const e of this.enemies) e.frozen = false;
    this.toast('Chuột trái / J: Chém combo 3 đòn  ·  Space / K: Lướt né  ·  L / Chuột phải: Đỡ & Parry');
  }

  /** Kiểm tra: nhảy thẳng tới một đợt (?stage=1|2|3). ?stage=0 chỉ bỏ qua tranh. */
  debugStage(n) {
    const ui = this.g.ui;
    ui.setVisible(true);
    ui.el.fade.style.opacity = 0;
    if (n === 0) { this.skipPaint = true; this.run().catch((e) => console.error('run', e.message, e.stack)); return; }
    this.lock = false;
    this.heart.play();
    if (n === 1) { this.stage = 1; this.spawnWave1(false); }
    else if (n === 2) this.spawnWave2();
    else this.startBoss();
  }

  /** Tranh mở màn: ảnh phủ kín, kéo lùi chậm, ánh sáng động trên tranh, bụi lửa bay, lời dẫn từng câu (Space để qua). */
  async paintings() {
    const g = this.g, ui = g.ui;
    const host = ui.el.paint;
    // Tranh phủ kín cả cửa sổ (cắt bớt cạnh thừa, ưu tiên giữ phần trên vì đáy tranh nằm dưới chữ); chữ nằm trong khung 480x270 ở giữa
    host.innerHTML = `<div class="pw" style="position:absolute;inset:0;opacity:0;transition:opacity .6s">
      <canvas class="pc" style="position:absolute"></canvas>
      <canvas class="pm" style="position:absolute"></canvas>
      <div style="position:absolute;left:0;right:0;bottom:0;height:calc(120px + var(--oy));background:linear-gradient(#09061000,#090610ec 78%)"></div>
      <div style="position:absolute;left:var(--ox);top:var(--oy);width:480px;height:270px">
        <div class="cap ol" style="position:absolute;left:30px;top:183px;width:420px;height:67px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;color:#fff1d4;opacity:0;transition:opacity .3s"></div>
        <div style="position:absolute;left:415px;top:252px;font-size:7px;color:#dec799">Space  ·  Tiếp</div>
      </div></div>`;
    // Nền đen đứng yên phía sau, chỉ lớp tranh mờ đi: lúc đổi tranh không được lộ sân đánh boss bên dưới
    host.style.transition = 'none';
    host.style.opacity = 1;
    host.style.background = '#050208';
    const wrap = host.querySelector('.pw');
    const pc = host.querySelector('.pc'), pm = host.querySelector('.pm'), cap = host.querySelector('.cap');
    // Ánh sáng động trên tranh (opening_light.gdshader) chạy bằng một renderer WebGL nhỏ riêng
    const lit = new PaintingLight(pc);
    const fit = () => {
      const cover = Math.max(innerWidth / 480, innerHeight / 270), w = 480 * cover, h = 270 * cover;
      for (const cv of [pc, pm]) {
        Object.assign(cv.style, { width: `${w / ui.scale}px`, height: `${h / ui.scale}px`, left: `calc(50% - ${w / ui.scale / 2}px)`, top: `${((innerHeight - h) * 0.15) / ui.scale}px` });
      }
      // vẽ đúng số điểm ảnh thật của màn hình, tối đa 4K
      const px = Math.min(3840, Math.round(w * devicePixelRatio));
      lit.resize(px, Math.round((px * 9) / 16));
      pm.width = px; pm.height = Math.round((px * 9) / 16);
    };
    fit();
    addEventListener('resize', fit);
    let next = false;
    const onKey = (e) => { if (e.code === 'Space') { next = true; e.preventDefault(); } };
    addEventListener('keydown', onKey);
    ui.fadeTo(0, 0.01);
    ui.el.fade.style.opacity = 1;
    ui.el.fade.style.background = '#050208';
    let alive = true;
    const t0 = performance.now();
    let shotI = 0, mag = 1.09, shotStart = 0;
    const draw = () => {
      if (!alive) return;
      const el = (performance.now() - t0) / 1000;
      lit.render(shotI, mag, el);
      drawMotes(pm, shotI, el - shotStart, mag);
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
    ui.el.fade.style.opacity = 0;
    for (let i = 0; i < PAINTINGS.length; i++) {
      lit.setImage(tex(PAINTINGS[i]).image);
      shotI = i;
      shotStart = (performance.now() - t0) / 1000;
      let secs = 0.6;
      for (const s of OPENING_TEXT[i]) secs += lineDur(s) + 0.58;
      const pull = { v: 1.09 };
      const startT = performance.now();
      const zoom = setInterval(() => { const k = Math.min(1, (performance.now() - startT) / 1000 / secs); mag = 1.09 - 0.09 * (0.5 - 0.5 * Math.cos(Math.PI * k)); pull.v = mag; }, 16);
      wrap.style.opacity = 1;
      await sleep(0.6);
      for (const line of OPENING_TEXT[i]) {
        cap.textContent = line;
        next = false;
        cap.style.opacity = 1;
        await sleep(0.32);
        let rem = lineDur(line);
        while (rem > 0 && !next) { await sleep(0.05); rem -= 0.05; }
        cap.style.opacity = 0;
        await sleep(0.26);
      }
      wrap.style.opacity = 0;
      await sleep(0.62);
      clearInterval(zoom);
    }
    alive = false;
    removeEventListener('keydown', onKey);
    removeEventListener('resize', fit);
    ui.el.fade.style.transition = 'none';
    ui.el.fade.style.opacity = 1;
    host.innerHTML = '';
    host.style.background = '';
    lit.dispose();
  }

  // ------------------------------------------------------------------ quái
  spawnEnemy(kind, pos, frozen = false) {
    const guard = kind === 'guard';
    const spr = new SheetSprite(guard ? 'hd2d/guard_combat.png' : 'hd2d/thrall_combat.png', { hf: 6, vf: 3, px: guard ? 0.03 : 0.026, offsetY: 28 });
    spr.root.position.copy(pos);
    this.scene.add(spr.root);
    const bar = this.hpBar(spr.root, guard ? 1.95 : 1.65, guard ? 1.15 : 0.9, [0.95, 0.24, 0.28]);
    this.enemies.push({
      spr, bar, kind, hp: guard ? 90 : 48, maxHp: guard ? 90 : 48, speed: guard ? 2.1 : 2.9, atkCd: rand(0.6, 1.4), windup: 0,
      windupMax: guard ? 0.52 : 0.42, strikeT: 0, stagger: 0, hurt: 0, deathT: 0, dying: false, dead: false, animT: Math.random() * 6, frozen,
      get pos() { return this.spr.root.position; },
    });
  }
  spawnWave1(frozen) { for (const p of [[-2.6, -2.0], [-1.4, -1.2], [-2.2, 0.4], [-0.4, -1.6]]) this.spawnEnemy('thrall', V3(p[0], 0, p[1]), frozen); }
  spawnWave2() {
    this.stage = 2;
    this.sfx('horn', -4, 0.9);
    this.spawnEnemy('guard', V3(4.6, 0, 0.2));
    this.spawnEnemy('guard', V3(5.4, 0, 2.0));
    this.toast('Quỷ Khiên Sắt tiến vào! Nhấn L / Chuột phải đúng nhịp để Parry phá giáp!');
  }
  startBoss() {
    prefetchBake();
    this.stage = 3;
    this.m.state = 'chase';
    this.m.stT = 0.8;
    this.sfx('horn', -2, 0.78);
    this.shake(0.35, 0.55);
    this.toast('QUỶ VƯƠNG MALAKOR xuất trận! Đỡ (L) nhát chém, lướt (Space) xuyên vòng xung kích!');
    if (!this.thr.busy) this.g.tween(this.thrain.root, 'position', this.malakor.root.position.clone().add(V3(1.7, 0, 0.5)), 0.5);
  }
  alive() { return this.enemies.filter((e) => !e.dead && !e.dying).length; }
  nearest(from) {
    let best = null, bd = 999;
    for (const e of this.enemies) { if (e.dead || e.dying) continue; const d = from.distanceTo(e.pos); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  // ------------------------------------------------------------------ đồng minh
  async aelionFire(cine = false) {
    const a = this.ael;
    a.shooting = true;
    const from = this.aelion.root.position.clone().add(V3(0.55, 0.92, 0));
    const tgt = this.nearest(from);
    let to = this.malakor.root.position.clone().add(V3(0, 1.1, 0));
    let hitBoss = false;
    if (tgt) to = tgt.pos.clone().add(V3(0, 0.72, 0));
    else if (this.stage === 3) hitBoss = true;
    this.aelion.setFlip(to.x < this.aelion.root.position.x);
    for (let i = 0; i < 4; i++) {
      this.aelion.show(4 + i);
      if (i === 2) {
        this.fx.arrow(from, to, () => (tgt && !tgt.dead && !tgt.dying ? tgt.pos.clone().add(V3(0, 0.72, 0)) : hitBoss && this.stage === 3 ? this.malakor.root.position.clone().add(V3(0, 1.15, 0)) : null), () => {
          if (tgt && !tgt.dead && !tgt.dying) { tgt.hp -= 14; tgt.hurt = 0.16; if (tgt.hp <= 0) this.kill(tgt); }
          else if (hitBoss && this.stage === 3) this.damageBoss(12);
        });
        this.fx.burst(from, [1.25, 1.12, 0.72, 0.85], 1.15, [1.0, 0.86, 0.42], 4);
        this.sfx('clang', -7, 1.5);
      }
      await this.g.wait(0.08);
    }
    if (cine) await this.g.wait(0.32);
    a.shooting = false;
  }

  async thrainCineSlam() {
    this.thr.busy = true;
    for (let i = 0; i < 4; i++) { this.thrain.show(4 + i); await this.g.wait(0.08); }
    this.sfx('clang', -3, 0.72);
    const p = this.thrain.root.position.clone().add(V3(-0.6, 0, 0));
    this.fx.ring(p, 2.5, [1.0, 0.72, 0.28, 0.9], 0.42);
    this.fx.burst(p.clone().add(V3(0, 0.45, 0)), [1.4, 0.95, 0.45, 1], 2.8, [1.0, 0.62, 0.18], 14);
    this.shake(0.28, 0.25);
    await this.g.wait(0.22);
    this.thr.busy = false;
  }

  async thrainAttack() {
    const T = this.thr;
    T.busy = true;
    const tgt = this.nearest(this.thrain.root.position);
    let to, hitBoss = false;
    if (tgt) to = tgt.pos.clone().add(V3(1.1, 0, 0.2));
    else if (this.stage === 3) { to = this.malakor.root.position.clone().add(V3(1.8, 0, 0.4)); hitBoss = true; }
    else { T.busy = false; return; }
    await this.g.tween(this.thrain.root, 'position', to, 0.45);
    if (this.lock || this.stage >= 4) { T.busy = false; return; }
    for (let i = 0; i < 4; i++) { this.thrain.show(4 + i); await this.g.wait(0.07); }
    this.sfx('clang', -6, 0.78);
    const tp = this.thrain.root.position;
    this.fx.ring(tp, 2.2, [1.0, 0.72, 0.3, 0.85], 0.34);
    this.fx.burst(tp.clone().add(V3(-0.4, 0.65, 0)), [1.4, 0.95, 0.42, 1], 2.5, [1.0, 0.64, 0.2], 12);
    if (hitBoss && this.stage === 3) this.damageBoss(16);
    else if (tgt && !tgt.dead && !tgt.dying) { tgt.hp -= 20; tgt.hurt = 0.2; if (tgt.hp <= 0) this.kill(tgt); }
    const rest = this.stage === 3 ? this.malakor.root.position.clone().add(V3(1.7, 0, 0.5)) : T.home.clone();
    await this.g.tween(this.thrain.root, 'position', rest, 0.55);
    T.busy = false;
  }

  // ------------------------------------------------------------------ người chơi
  triggerSlash() {
    const P = this.p;
    P.strikeDir = dir8(P.face.x, P.face.y);
    P.slashT = 0.28;
    P.slashRow = clamp(P.combo, 1, 3);
  }

  attack() {
    const P = this.p;
    if (P.atkCd > 0 || P.dashT > 0) return;
    P.atkCd = 0.3;
    P.combo = (P.combo % 3) + 1;
    P.comboReset = 0.85;
    this.triggerSlash();
    this.sfx('clang', -6, 1.05 + P.combo * 0.09);
    let ad = P.face.clone().normalize();
    const ne = this.nearest(this.player);
    if (ne) {
      const d = ne.pos.clone().sub(this.player);
      if (d.length() < 4.5) { ad.set(d.x, d.z).normalize(); if (Math.abs(d.x) > 0.15) P.faceLeft = d.x < 0; }
    } else if (this.stage === 3 && this.player.distanceTo(this.malakor.root.position) < 5) {
      const d = this.malakor.root.position.clone().sub(this.player);
      ad.set(d.x, d.z).normalize();
      if (Math.abs(d.x) > 0.15) P.faceLeft = d.x < 0;
    }
    const ax = this.g.axis();
    if (ax.x && ax.z) { ad.set(ax.x, ax.z).normalize(); P.faceLeft = ax.x < 0; }
    P.strikeDir = dir8(ad.x, ad.y);
    const SL = 'hd2d/slash_hero.png';
    if (P.combo === 1) this.fx.slash(this.player, ad, SL, [1.45, 1.38, 1.1, 1], 3.1, -64, 12, [1.0, 0.9, 0.54]);
    else if (P.combo === 2) this.fx.slash(this.player, ad, SL, [1.1, 1.42, 1.55, 1], 3.25, -24, -38, [0.7, 0.94, 1.0]);
    else this.fx.slash(this.player, ad, SL, [1.55, 1.35, 0.82, 1], 4.0, -14, 74, [1.0, 0.82, 0.36]);
    P.vel.set(ad.x * 4.5, ad.y * 4.5);
    const dmg = P.combo === 3 ? 26 : 17;
    let landed = false;
    for (const e of this.enemies) {
      if (e.dead || e.dying) continue;
      const d = e.pos.clone().sub(this.player);
      if (d.length() < 2.85) {
        const blocked = e.kind === 'guard' && e.stagger <= 0 && P.combo < 3;
        e.hp -= dmg * (blocked ? 0.35 : 1);
        e.hurt = 0.2;
        const push = d.normalize().multiplyScalar(blocked ? 0.45 : 1.05);
        e.pos.x = clamp(e.pos.x + push.x, -8.2, 8.2);
        e.pos.z = clamp(e.pos.z + push.z, -5.2, 5.2);
        this.fx.burst(e.pos.clone().add(V3(0, 0.92, 0)), blocked ? [0.85, 0.95, 1.25, 0.95] : [1.45, 1.18, 0.68, 1], blocked ? 1.65 : P.combo === 3 ? 2.75 : 2.25, [1.0, 0.8, 0.36], blocked ? 6 : P.combo === 3 ? 14 : 10);
        if (!landed) this.comic.hit(e.pos.clone().add(V3(0, 1.5, 0)), blocked ? 1 : P.combo);
        landed = true;
        if (e.hp <= 0) this.kill(e);
      }
    }
    const bossHit = this.stage === 3 && this.player.distanceTo(this.malakor.root.position) < 3.4;
    if (bossHit && !landed) this.comic.hit(this.malakor.root.position.clone().lerp(this.player, 0.32).add(V3(0, 2.0, 0)), P.combo);
    // chém hụt: "VÈO!" phía trước lưỡi kiếm
    if (!landed && !bossHit) this.comic.miss(this.player.clone().add(V3(ad.x * 1.3, 1.35, ad.y * 1.3)), ad.x < 0 ? -1 : 1);
    if (bossHit) {
      const hp = this.malakor.root.position.clone().lerp(this.player, 0.32).add(V3(0, 1.15, 0));
      this.fx.burst(hp, [1.5, 1.22, 0.72, 1], P.combo === 3 ? 2.9 : 2.35, [1.0, 0.84, 0.4], P.combo === 3 ? 14 : 10);
      this.damageBoss(dmg);
    }
  }

  dash() {
    const P = this.p;
    if (P.dashCd > 0 || P.st < 18) return;
    P.st = Math.max(0, P.st - 18);
    P.dashT = 0.24;
    P.dashCd = 0.52;
    P.dashDir.copy(P.face).normalize();
    P.ghostCd = 0;
    if (Math.abs(P.dashDir.x) > 0.15) P.faceLeft = P.dashDir.x < 0;
  }

  hurtPlayer(amount, from) {
    const P = this.p;
    if (P.dashT > 0 || this.lock) return;
    if (P.parryT > 0) {
      this.sfx('clang', -1, 1.55);
      this.shake(0.28, 0.24);
      this.fx.burst(this.player.clone().lerp(from, 0.35).add(V3(0, 1, 0)), [1.6, 1.48, 0.92, 1], 3.4, [1.0, 0.92, 0.52], 16);
      this.toast('PARRY HOÀN HẢO!');
      for (const e of this.enemies) if (!e.dead && !e.dying && e.pos.distanceTo(from) < 2.5) { e.stagger = 2.4; e.windup = 0; e.strikeT = 0; }
      if (this.stage === 3 && this.malakor.root.position.distanceTo(from) < 3.4) { this.m.state = 'recover'; this.m.stT = 1.6; this.damageBoss(28); }
      return;
    }
    P.hp = Math.max(10, P.hp - amount * (P.guard ? 0.35 : 1));
    P.hurtT = 0.24;
    this.shake(0.22, 0.2);
    this.sfx('clang', -5, 0.72);
    this.fx.burst(this.player.clone().add(V3(0, 0.95, 0)), [1.4, 0.45, 0.45, 0.95], 1.9, [1.0, 0.3, 0.28], 8);
  }

  kill(e) {
    if (e.dying || e.dead) return;
    e.dying = true;
    e.deathT = 0.45;
    e.bar.root.visible = false;
    this.fx.ring(e.pos, 1.5, [0.82, 0.44, 1.0, 0.9], 0.34);
    this.fx.burst(e.pos.clone().add(V3(0, 0.85, 0)), [1.35, 0.75, 1.45, 1], 2.4, [0.85, 0.42, 1.0], 12);
  }

  damageBoss(d) {
    if (this.stage !== 3) return;
    this.m.hp = Math.max(0, this.m.hp - d);
    this.m.hurtT = 0.16;
    this.fx.ring(this.malakor.root.position, 1.5, [0.95, 0.78, 1.0, 0.85], 0.26);
    if (this.m.hp <= 0) this.finale();
  }

  blocked(x, z) {
    if (x < -8.2 || x > 8.2 || z < -5.2 || z > 5.4) return true;
    for (const [cx, cz, w, d] of SOLIDS) if (Math.abs(x - cx) < w / 2 + 0.3 && Math.abs(z - cz) < d / 2 + 0.3) return true;
    return false;
  }

  updatePlayer(dt) {
    const P = this.p, g = this.g;
    if (g.hit('KeyJ', 'Mouse0')) this.attack();
    if (g.hit('Space', 'KeyK')) this.dash();
    if (g.hit('KeyL', 'Mouse2')) { P.parryT = 0.28; P.guard = true; }
    P.atkCd = Math.max(0, P.atkCd - dt);
    P.dashCd = Math.max(0, P.dashCd - dt);
    P.parryT = Math.max(0, P.parryT - dt);
    P.hurtT = Math.max(0, P.hurtT - dt);
    P.comboReset = Math.max(0, P.comboReset - dt);
    if (P.comboReset <= 0) P.combo = 0;
    P.guard = g.down('KeyL') || g.mouse.right;
    P.st = Math.min(P.maxSt, P.st + (P.guard ? 8 : 26) * dt);
    const mt = (a, b, s) => (a < b ? Math.min(b, a + s) : Math.max(b, a - s));
    if (P.dashT > 0) {
      P.dashT -= dt;
      P.vel.set(P.dashDir.x * 11.8, P.dashDir.y * 11.8);
      P.moving = true;
      P.ghostCd -= dt;
      if (P.ghostCd <= 0) { P.ghostCd = 0.065; this.fx.ghost(this.kael, this.player, [0.65, 0.85, 1.0, 0.58], 0.24); }
    } else if (P.slashT > 0.12) {
      P.vel.set(mt(P.vel.x, 0, 14 * dt), mt(P.vel.y, 0, 14 * dt));
      P.moving = false;
    } else {
      const ax = g.axis();
      P.sprint = g.down('ShiftLeft', 'ShiftRight') && !P.guard;
      const spd = P.sprint ? 5.8 : P.guard ? 2.2 : 3.8;
      if (ax.x || ax.z) {
        const l = Math.hypot(ax.x, ax.z);
        P.face.set(ax.x / l, ax.z / l);
        P.dir = dir8(P.face.x, P.face.y);
        if (Math.abs(P.face.x) > 0.15) P.faceLeft = P.face.x < 0;
        P.vel.set(P.face.x * spd, P.face.y * spd);
        P.moving = true;
      } else {
        P.vel.set(mt(P.vel.x, 0, 26 * dt), mt(P.vel.y, 0, 26 * dt));
        P.moving = false;
      }
    }
    const nx = this.player.x + P.vel.x * dt, nz = this.player.z + P.vel.y * dt;
    if (!this.blocked(nx, this.player.z)) this.player.x = nx;
    if (!this.blocked(this.player.x, nz)) this.player.z = nz;
  }

  animPlayer(dt) {
    const P = this.p, k = this.kael;
    if (P.slashT > 0 && P.strikeDir % 2 === 1) {
      k.setSheet(this.diag, 6, 12);
      k.setFlip(false);
      k.frame(Math.floor(clamp(1 - P.slashT / 0.28, 0, 0.999) * 6), Math.floor(P.strikeDir / 2) * 3 + P.slashRow - 1);
    } else if (P.slashT > 0) {
      k.setSheet('hd2d/kael_actions.png', 6, 6);
      k.setFlip(P.faceLeft);
      k.frame(Math.floor(clamp(1 - P.slashT / 0.28, 0, 0.999) * 6), P.slashRow);
    } else if (P.dashT > 0) {
      k.setSheet('hd2d/kael_actions.png', 6, 6);
      k.setFlip(P.faceLeft);
      k.frame(Math.floor(clamp(1 - P.dashT / 0.24, 0, 0.999) * 6), 4);
    } else if (P.guard || P.parryT > 0) {
      k.setSheet('hd2d/kael_actions.png', 6, 6);
      k.setFlip(P.faceLeft);
      k.frame(P.parryT > 0.14 ? 1 : P.parryT > 0 ? 2 : 0, 5);
    } else if (P.moving && P.sprint) {
      k.setSheet('hd2d/kael_actions.png', 6, 6);
      k.setFlip(P.faceLeft);
      P.animT += dt * 13;
      k.frame(Math.floor(P.animT) % 6, 0);
    } else {
      k.setSheet('anim8/kael.png', 12, 16);
      k.setFlip(false);
      P.animT += dt * (P.moving ? 13 : 7);
      k.frame(Math.floor(P.animT) % 12, P.moving ? P.dir + 8 : P.dir);
    }
    if (P.hurtT > 0) k.tint(1.8, 0.65, 0.65); else k.tint(1, 1, 1);
    // sprite kéo về phía camera một chút (không bị mép đá phía trước chân che mất)
    const toCam = this.camera.position.clone().sub(this.player).normalize().multiplyScalar(0.3);
    k.root.position.copy(this.player).add(toCam);
    k.root.position.y += this.hop ?? 0;
  }

  updateEnemies(dt) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      const s = e.spr;
      e.bar.root.visible = !e.dying && !e.frozen;
      e.bar.root.quaternion.copy(this.camera.quaternion);
      this.setBar(e.bar, e.hp / e.maxHp);
      if (e.dying) {
        e.deathT -= dt;
        const f = clamp(1 - e.deathT / 0.45, 0, 0.999);
        s.frame(Math.floor(f * 6), 2);
        s.tint(1, 0.7, 1.1, Math.max(0, 1 - f));
        if (e.deathT <= 0) { e.dead = true; this.scene.remove(s.root); }
        continue;
      }
      if (e.frozen) { e.animT += dt * 6; s.frame(Math.floor(e.animT) % 6, 0); continue; }
      e.hurt = Math.max(0, e.hurt - dt);
      e.stagger = Math.max(0, e.stagger - dt);
      const to = this.player.clone().sub(e.pos);
      const dist = to.length();
      const v = new THREE.Vector2(to.x, to.z).normalize();
      if (Math.abs(to.x) > 0.1) s.setFlip(to.x < 0);
      if (e.stagger > 0) { e.animT += dt * 8; s.frame(Math.floor(e.animT) % 3, 2); s.tint(1.15, 1.02, 0.62); continue; }
      if (e.hurt > 0) s.tint(1.9, 0.6, 0.6); else s.tint(1, 1, 1);
      if (e.strikeT > 0) {
        e.strikeT -= dt;
        s.frame(2 + Math.floor(clamp(1 - e.strikeT / 0.3, 0, 0.999) * 4), 1);
      } else if (e.windup > 0) {
        e.windup -= dt;
        s.frame(Math.floor(clamp(1 - e.windup / e.windupMax, 0, 0.999) * 2), 1);
        s.tint(1.35, 0.85, 0.72);
        if (e.windup <= 0) {
          e.strikeT = 0.3;
          e.pos.x = clamp(e.pos.x + v.x * 0.55, -8.2, 8.2);
          e.pos.z = clamp(e.pos.z + v.y * 0.55, -5.2, 5.2);
          if (e.kind === 'guard') this.fx.slash(e.pos, v, 'hd2d/slash_void.png', [1.35, 0.8, 1.55, 1], 3.4, -18, 72, [0.84, 0.42, 1.0]);
          else this.fx.slash(e.pos, v, 'hd2d/slash_crimson.png', [1.5, 0.72, 0.78, 1], 2.7, -34, 26, [1.0, 0.32, 0.36]);
          if (dist < 2.35) this.hurtPlayer(e.kind === 'guard' ? 16 : 10, e.pos);
          e.atkCd = e.kind === 'guard' ? 1.45 : 1.1;
        }
      } else if (dist > 1.55) {
        e.pos.x = clamp(e.pos.x + v.x * e.speed * dt, -8.2, 8.2);
        e.pos.z = clamp(e.pos.z + v.y * e.speed * dt, -5.2, 5.2);
        e.animT += dt * (e.kind === 'thrall' ? 10 : 8);
        s.frame(Math.floor(e.animT) % 6, 0);
      } else {
        e.animT += dt * 6;
        s.frame(Math.floor(e.animT) % 6, 0);
        e.atkCd -= dt;
        if (e.atkCd <= 0) e.windup = e.windupMax;
      }
    }
  }

  updateAllies(dt) {
    if (!this.ael.shooting) this.aelion.show(Math.floor(this.t * 5) % 4);
    this.ael.cd -= dt;
    if (this.ael.cd <= 0 && !this.ael.shooting && (this.alive() > 0 || this.stage === 3)) { this.ael.cd = this.stage === 3 ? 1.9 : 2.4; this.aelionFire(false); }
    if (!this.thr.busy) this.thrain.show(Math.floor(this.t * 5) % 4);
    this.thr.cd -= dt;
    if (this.thr.cd <= 0 && !this.thr.busy && (this.alive() > 0 || this.stage === 3)) { this.thr.cd = this.stage === 3 ? 2.6 : 2.1; this.thrainAttack(); }
  }

  updateBoss(dt) {
    const M = this.m, ms = this.malakor, mp = ms.root.position;
    M.hurtT = Math.max(0, M.hurtT - dt);
    if (this.stage >= 5 || M.state === 'explode') return;
    if (M.hurtT > 0 && this.stage === 3 && M.state === 'chase') { ms.show(18); ms.tint(1.8, 0.7, 0.9); return; }
    if (M.hurtT > 0) ms.tint(1.8, 0.7, 0.9); else ms.tint(1, 1, 1);
    if (this.stage < 3) { ms.show(Math.floor(this.t * 2.5) % 2); return; }
    M.stT -= dt; M.slamCd -= dt; M.chargeCd -= dt;
    const to = this.player.clone().sub(mp);
    const dist = to.length();
    const d2 = new THREE.Vector2(to.x, to.z).normalize();
    if (['chase', 'windup_slash', 'windup_charge'].includes(M.state)) ms.setFlip(to.x < 0);
    switch (M.state) {
      case 'chase':
        ms.show(2 + (Math.floor(this.t * 6.5) % 3));
        if (dist > 2.2) { const d = to.clone().normalize(); mp.x = clamp(mp.x + d.x * 2.5 * dt, -7.2, 7.2); mp.z = clamp(mp.z + d.z * 2.5 * dt, -4.6, 4.4); }
        if (M.slamCd <= 0) { M.state = 'windup_slam'; M.stT = 0.65; M.slamCd = 6.5; }
        else if (M.chargeCd <= 0 && dist > 3.2) { M.state = 'windup_charge'; M.stT = 0.48; M.chargeCd = 5; M.chargeDir.copy(to).normalize(); }
        else if (dist <= 2.7) { M.state = 'windup_slash'; M.stT = 0.52; }
        break;
      case 'windup_slash':
        ms.show(M.stT > 0.25 ? 6 : 7); ms.tint(1.4, 0.75, 0.55);
        if (M.stT <= 0) {
          M.state = 'slash'; M.stT = 0.28;
          this.sfx('clang', -3, 0.68);
          this.fx.slash(mp, d2, 'hd2d/slash_void.png', [1.55, 0.82, 1.7, 1], 4.9, -46, 18, [0.95, 0.42, 1.0]);
          this.fx.ring(mp, 2.9, [0.92, 0.36, 1.0, 0.85], 0.3);
          if (dist < 3.25) this.hurtPlayer(22, mp);
        }
        break;
      case 'slash':
        ms.show(M.stT > 0.14 ? 8 : 9);
        if (M.stT <= 0) { M.state = 'recover'; M.stT = 0.7; }
        break;
      case 'windup_charge':
        ms.show(12); ms.tint(1.2, 0.55, 1.55);
        if (M.stT <= 0) { M.state = 'charge'; M.stT = 0.42; this.sfx('hiss', -3, 1.05); }
        break;
      case 'charge':
        ms.show(13 + (Math.floor(this.t * 12) % 2));
        mp.x = clamp(mp.x + M.chargeDir.x * 11.5 * dt, -7.4, 7.4);
        mp.z = clamp(mp.z + M.chargeDir.z * 11.5 * dt, -4.6, 4.6);
        if (Math.floor(this.t * 25) % 2 === 0) this.fx.ghost(ms, mp, [0.7, 0.3, 1.0, 0.42], 0.2);
        if (dist < 2.2) {
          this.fx.slash(mp, new THREE.Vector2(M.chargeDir.x, M.chargeDir.z), 'hd2d/slash_void.png', [1.45, 0.78, 1.65, 1], 4.2, -24, -32, [0.92, 0.38, 1.0]);
          this.hurtPlayer(20, mp);
          M.stT = 0;
        }
        if (M.stT <= 0) { M.state = 'recover'; M.stT = 0.72; }
        break;
      case 'windup_slam':
        ms.show(6); ms.tint(0.95, 0.55, 1.6);
        if (M.stT <= 0) {
          M.state = 'slam'; M.stT = 0.35;
          this.sfx('hiss', -2, 0.8);
          this.shake(0.35, 0.35);
          this.fx.burst(mp.clone().add(V3(0, 0.65, 0)), [1.35, 0.68, 1.65, 1], 4.2, [0.85, 0.32, 1.0], 16);
          this.fx.ring(mp, 7.2, [0.75, 0.25, 1.0, 0.95], 0.95, (r, c) => {
            if (this.lock) return false;
            const pd = Math.hypot(this.player.x - c.x, this.player.z - c.z);
            if (Math.abs(pd - r) < 0.65) { this.hurtPlayer(20, c); return true; }
            return false;
          });
        }
        break;
      case 'slam':
        ms.show(16);
        if (M.stT <= 0) { M.state = 'recover'; M.stT = 0.9; }
        break;
      case 'recover':
        ms.show(0);
        if (M.stT <= 0) { M.state = 'chase'; M.stT = 0.5; }
        break;
      default: break;
    }
    this.separate();
  }

  separate() {
    const pl = this.player;
    if (this.stage === 3 && this.malakor.root.visible) {
      const mp = this.malakor.root.position;
      const dx = mp.x - pl.x, dz = mp.z - pl.z, d = Math.hypot(dx, dz);
      if (d < 1.75) {
        const nx = d > 0.01 ? dx / d : 0, nz = d > 0.01 ? dz / d : -1, ov = 1.75 - d;
        mp.x = clamp(mp.x + nx * ov * 0.72, -7.4, 7.4); mp.z = clamp(mp.z + nz * ov * 0.72, -4.6, 4.4);
        pl.x = clamp(pl.x - nx * ov * 0.28, -8.2, 8.2); pl.z = clamp(pl.z - nz * ov * 0.28, -5.0, 5.2);
      }
    }
    const live = this.enemies.filter((e) => !e.dead && !e.dying);
    for (let i = 0; i < live.length; i++) {
      const a = live[i].pos;
      const dx = a.x - pl.x, dz = a.z - pl.z, d = Math.hypot(dx, dz), mn = live[i].kind === 'guard' ? 1.05 : 0.92;
      if (d < mn) { const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0; a.x = clamp(a.x + nx * (mn - d), -8.2, 8.2); a.z = clamp(a.z + nz * (mn - d), -5.0, 5.2); }
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j].pos;
        const ex = a.x - b.x, ez = a.z - b.z, de = Math.hypot(ex, ez);
        if (de < 0.9) {
          const nx = de > 0.01 ? ex / de : 1, nz = de > 0.01 ? ez / de : 0, ov = (0.9 - de) * 0.5;
          a.x += nx * ov; a.z += nz * ov; b.x -= nx * ov; b.z -= nz * ov;
        }
      }
    }
  }

  checkWaves() {
    if (this.waveBusy) return;
    if ((this.stage === 1 || this.stage === 2) && this.alive() === 0) {
      this.waveBusy = true;
      const st = this.stage;
      this.g.wait(1.0).then(() => {
        this.waveBusy = false;
        if (this.stage === 1 && st === 1) this.spawnWave2();
        else if (this.stage === 2 && st === 2) this.startBoss();
      });
    }
  }

  // ------------------------------------------------------------------ kết: Malakor sáng rực rồi vỡ tung
  /** Nối đòn kết liễu (engine/finisher.js) vào Kael của phần Mở đầu. */
  makeFinisher() {
    const P = this.p, SL = 'hd2d/slash_hero.png';
    return new Finisher({
      scene: this.scene, camera: this.camera, game: this.g,
      kael: () => this.player,
      walk: (dx, dz) => { if (!this.blocked(this.player.x + dx, this.player.z)) this.player.x += dx; if (!this.blocked(this.player.x, this.player.z + dz)) this.player.z += dz; },
      dir: (x, z) => { P.face.set(x, z); P.dir = P.strikeDir = dir8(x, z); P.faceLeft = x < 0; P.vel.set(0, 0); P.guard = false; },
      pose: (kind, k, row) => { P.dashT = kind === 'dash' ? 0.24 * (1 - k) + 0.001 : 0; P.slashT = kind === 'slash' ? 0.28 * (1 - k) + 0.001 : 0; if (row) P.slashRow = row; },
      lift: (y) => { this.hop = y; },
      mesh: () => this.kael.mesh,
      freeze: (t) => { const c = t.clone(); c.needsUpdate = true; return c; },
      slash: (at, d, size, x, r) => { const p = V3(at.x - d.x * 0.5, at.y + 0.6, at.z - d.z * 0.5), v = new THREE.Vector2(d.x, d.z); this.fx.slash(p, v, SL, [1.4, 1.2, 0.7, 0.9], size, x, r, [1.0, 0.84, 0.45]); this.fx.slash(p, v, SL, [0.6, 0.8, 1.0, 0.8], size, x - 16, r - 34, [0.7, 0.94, 1.0]); },
      burst: (at, size, n) => this.fx.burst(at, [1.6, 1.35, 0.9, 1], size, [1.0, 0.84, 0.45], n),
      word: (at, s) => this.comic.shout(at, s),
      sfx: (...a) => this.sfx(...a),
      bars: (on) => { if (on) this.g.ui.cinemaBars(true, 0.25); }, // finale() còn giữ viền đen
    });
  }

  async finale() {
    if (this.stage === 5) return;
    const g = this.g, ui = g.ui;
    this.stage = 5;
    this.m.state = 'explode';
    this.lock = true;
    for (const e of this.enemies) {
      if (!e.dead && !e.dying) this.kill(e);
      if (e.spr.root.visible) g.tween(e.spr.root, 'scale', V3(1.3, 0.05, 1), 0.35).then(() => { e.spr.root.visible = false; });
    }
    const root = this.malakor.root, home = root.position.x;
    await this.finisher.play({ pos: () => root.position, tall: 2.5, tint: (r, g, b) => (r === null ? this.malakor.tint(1, 1, 1) : this.malakor.tint(r, g, b)), shift: (x) => { root.position.x = home + x; } });
    const mp = this.malakor.root.position;
    this.camTarget = mp.clone().add(V3(0, -0.95, 2.3));
    this.sfx('clang', 0, 0.6);
    this.shake(0.35, 1.5);
    this.heart.pitch = 1.38;
    const col = [21, 22, 23];
    for (let step = 0; step < 9; step++) {
      this.malakor.show(col[Math.min(Math.floor(step / 3), 2)]);
      const pct = (step + 1) / 9;
      const gm = 1.1 + 0.65 * pct * pct;
      this.malakor.tint(gm, gm * 0.92, gm * 1.1);
      for (let c = 0; c < 3 + step; c++) this.fx.ember(mp.clone().add(V3(rand(-0.7, 0.7), rand(0.4, 2.0), 0.15)), Math.random() < 0.5 ? [0.86, 0.6, 1.0] : [1.0, 0.92, 0.7]);
      this.chest.intensity = (2.8 + 13.2 * pct) * Math.PI * 0.5;
      this.chest.distance = 12 + 16 * pct;
      if (step % 2 === 0) {
        this.fx.ring(mp, 2 + 1.6 * pct, [0.92, 0.8, 1.0, 0.7], 0.45);
        this.fx.burst(mp.clone().add(V3(0, 0.9, 0.2)), [1.15, 0.95, 1.3, 1], 0.9 + 0.6 * pct, [0.9, 0.7, 1.0], 6);
      }
      this.shake(0.2 + 0.38 * pct, 0.22);
      await g.wait(0.16);
    }
    const blast = mp.clone().add(V3(0, 1.35, 0));
    this.sfx('hiss', 1.5, 0.68);
    this.sfx('clang', 1.5, 0.52);
    ui.flash('rgb(242,224,255)', 0.42, 0.5);
    this.shake(0.45, 0.9);
    this.shatter();
    this.malakor.root.visible = false;
    this.chest.intensity = 0;
    this.fx.ring(mp, 7.5, [0.95, 0.85, 1.0, 0.85], 0.75);
    this.fx.burst(blast, [1.3, 1.1, 1.45, 1], 2.2, [0.9, 0.75, 1.0], 18);
    await g.wait(1.6);
    this.camTarget = this.aelion.root.position.clone().add(V3(0.8, 0.6, 0));
    this.shake(0.32, 0.45);
    await g.wait(0.28);
    await this.say([['Cung thủ Tiên Tộc', 'Không xong rồi! Lõi ánh sáng vỡ tung rồi— tránh ra mau!!']]);
    this.camTarget = this.thrain.root.position.clone().add(V3(-0.8, 0.6, 0));
    this.shake(0.4, 0.55);
    await g.wait(0.28);
    await this.say([['Chiến binh Người Lùn', 'Giữ chặt lấy!! Ánh sáng đang nuốt chửng tất cả—!!']]);
    this.camTarget = this.player.clone().add(V3(0, 0.8, -0.6));
    this.sfx('hiss', 2, 0.58);
    this.shake(0.85, 1.25);
    this.fx.ring(mp, 22, [1, 1, 1, 1], 1.15);
    this.fx.burst(this.player.clone().add(V3(0, 1.2, -1)), [2, 2, 2, 1], 11, [1, 1, 1], 22);
    await ui.whiteOut(1.1);
    this.drone.stop();
    this.heart.stop();
    await g.wait(0.75);
    this.sfx('drip', -2);
    await g.wait(1.15);
    this.onDone?.();
  }

  /** Cắt khung hình hiện tại của Malakor thành mảnh 3x3 điểm ảnh, vết nứt lan từ ngực ra; mảnh nóng trắng tím rồi nguội thành tro. */
  shatter() {
    const sp = this.malakor;
    const img = sp.tex.image;
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const cx2 = c.getContext('2d');
    cx2.drawImage(img, 0, 0);
    const data = cx2.getImageData(0, 0, img.width, img.height).data;
    const W = img.width, H = img.height, ps = sp.px, off = 34, flip = sp.flip;
    const base = sp.root.position.clone();
    const chest = { x: W * 0.5, y: H * 0.42 };
    const maxD = Math.hypot(W, H) * 0.6;
    const cs = 3;
    const geo = new THREE.PlaneGeometry(cs * ps, cs * ps);
    for (let py = 0; py < H; py += cs) for (let px = 0; px < W; px += cs) {
      let op = 0;
      for (let y = py; y < Math.min(py + cs, H); y++) for (let x = px; x < Math.min(px + cs, W); x++) if (data[(y * W + x) * 4 + 3] > 128) op++;
      if (op < 3) continue;
      const t = sp.tex.clone();
      t.needsUpdate = true;
      t.repeat.set((flip ? -cs : cs) / W, cs / H);
      t.offset.set((flip ? px + cs : px) / W, 1 - (py + cs) / H);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, transparent: true, side: THREE.DoubleSide }));
      const cxp = px + cs * 0.5, cyp = py + cs * 0.5;
      const lx = (flip ? W * 0.5 - cxp : cxp - W * 0.5) * ps;
      const ly = (H * 0.5 - cyp + off) * ps;
      m.position.copy(base).add(V3(lx, ly, 0.02));
      this.scene.add(m);
      const fc = { x: cxp - chest.x, y: cyp - chest.y };
      const d = Math.hypot(fc.x, fc.y) / maxD;
      const dir3 = V3(fc.x * (flip ? -1 : 1), -fc.y, rand(-6, 6)).normalize();
      const heavy = Math.random() < 0.35;
      const spd = heavy ? rand(1.2, 3.4) : rand(0.5, 1.6);
      this.frags.push({
        m, t: 0, delay: d * 0.55 + rand(0, 0.1), vel: dir3.multiplyScalar(spd).add(V3(0, heavy ? rand(0.6, 2.2) : rand(0.2, 0.7), 0)),
        heavy, spin: rand(-7, 7), dur: heavy ? rand(1.1, 1.7) : rand(1.6, 2.6), home: m.position.clone(), phase: Math.random() * 6.28,
      });
    }
  }

  updateFrags(dt) {
    const hot = new THREE.Color(2.1, 1.8, 2.4), mid = new THREE.Color(1.1, 0.95, 1.2), ash = new THREE.Color(0.4, 0.26, 0.55);
    for (let i = this.frags.length - 1; i >= 0; i--) {
      const f = this.frags[i];
      f.t += dt;
      const m = f.m;
      if (f.t < f.delay) {
        const k = f.t / Math.max(f.delay, 0.01);
        m.position.copy(f.home).add(V3(rand(-0.012, 0.012), rand(-0.012, 0.012), 0).multiplyScalar(1 + k * 2));
        const gg = 1.15 + 0.75 * k;
        m.material.color.setRGB(gg, gg * 0.92, gg * 1.12);
        continue;
      }
      const lt = f.t - f.delay, fr = Math.min(1, lt / f.dur);
      if (f.heavy) { f.vel.y -= 9 * dt; f.vel.multiplyScalar(1 - 0.6 * dt); }
      else { f.vel.y += 0.9 * dt; f.vel.x += Math.sin(lt * 3 + f.phase) * 0.8 * dt; f.vel.multiplyScalar(1 - 1.1 * dt); }
      m.position.addScaledVector(f.vel, dt);
      if (m.position.y < 0.03) { m.position.y = 0.03; f.vel.y = Math.abs(f.vel.y) * 0.25; f.vel.x *= 0.5; f.vel.z *= 0.5; }
      m.rotation.z += f.spin * dt;
      const col = fr < 0.12 ? hot.clone().lerp(mid, fr / 0.12) : mid.clone().lerp(ash, (fr - 0.12) / 0.88);
      m.material.color.copy(col);
      m.material.opacity = clamp(1 - Math.max(0, (fr - 0.6) / 0.4), 0, 1);
      m.scale.setScalar(1 - 0.55 * fr);
      if (Math.random() < 0.004) this.fx.ember(m.position, [0.86, 0.6, 1.0]);
      if (fr >= 1) { this.scene.remove(m); m.material.map.dispose(); m.material.dispose(); this.frags.splice(i, 1); }
    }
  }

  // ------------------------------------------------------------------ vòng lặp
  update(dt, paused) {
    this.t += dt;
    this.finisher.update(this.g.real);
    const g = this.g, P = this.p;
    if (!paused) {
      this.accent.forEach((l, i) => { l.intensity = (1.45 + Math.sin(this.t * (5.5 + i * 1.7)) * 0.25) * Math.PI; });
      for (const [i, tc] of this.torches.entries()) {
        tc.fl.frame(Math.floor(this.t * 10 + i * 2.3) % 8, 0);
        const fy = 1 + Math.sin(this.t * 15 + tc.ph) * 0.12 + Math.cos(this.t * 27 + tc.ph * 1.9) * 0.08;
        const hs = 0.92 + (fy - 0.85) * 0.48;
        tc.halo.scale.set(hs, hs, 1);
        tc.halo.material.opacity = clamp(0.17 + (fy - 0.88) * 0.2, 0.1, 0.26);
        tc.l.intensity = (1.95 + Math.sin(this.t * 13.5 + tc.ph * 2.1) * 0.32 + Math.cos(this.t * 22 + tc.ph) * 0.2) * Math.PI;
      }
      this.emberCd = (this.emberCd ?? 0) - dt;
      if (this.emberCd <= 0) { this.emberCd = 0.11; this.fx.ember(this.torches[Math.floor(Math.random() * this.torches.length)].top, [1.0, 0.58, 0.16]); }
      if (P.slashT > 0) P.slashT = Math.max(0, P.slashT - dt);
      this.fx.update(dt);
      this.comic.update(this.g.real);
      this.updateFrags(dt);
      if (!this.lock) {
        this.updatePlayer(dt);
        this.updateEnemies(dt);
        this.updateAllies(dt);
        this.updateBoss(dt);
        this.checkWaves();
      } else {
        P.moving = false;
        if (!this.ael.shooting) this.aelion.show(Math.floor(this.t * 5) % 4);
        if (!this.thr.busy) this.thrain.show(Math.floor(this.t * 5) % 4);
        if (this.m.state === 'dormant') this.malakor.show(Math.floor(this.t * 2.5) % 2);
        this.updateEnemies(0);
      }
      this.animPlayer(dt);
    }
    for (const tc of this.torches) { tc.fl.update(this.camera); tc.halo.quaternion.copy(this.camera.quaternion); }
    this.mBar.root.quaternion.copy(this.camera.quaternion);
    this.syncHud();
    // đòn kết liễu áp sát máy quay sau cùng; khung sau máy quay của cảnh đi tiếp từ chỗ cũ
    if (this.finisher.on && this.camAt) this.camera.position.copy(this.camAt);
    this.updateCamera(dt);
    this.camAt = this.finisher.on ? this.camera.position.clone() : null;
    this.finisher.frame();
  }

  syncHud() {
    const ui = this.g.ui, P = this.p;
    ui.setBar('hp', P.hp, P.maxHp);
    ui.setBar('st', P.st, P.maxSt);
    const showB = this.stage === 3;
    ui.setBoss(showB ? `QUỶ VƯƠNG MALAKOR  (${Math.ceil(this.m.hp)} / ${this.m.maxHp})` : null, this.m.hp, this.m.maxHp);
    this.mBar.root.visible = showB;
    if (showB) this.setBar(this.mBar, this.m.hp / this.m.maxHp);
    ui.setObjective(this.stage === 1 ? `Hạ lũ Quỷ Tro (${this.alive()} còn lại) · J: Chém · Space: Né`
      : this.stage === 2 ? `Hạ Quỷ Khiên Sắt (${this.alive()} còn lại) · L: Đỡ/Parry`
        : this.stage === 3 ? 'Đánh bại Quỷ Vương Malakor cùng đồng đội' : '');
  }

  updateCamera(dt) {
    if (!this.lock) {
      const want = V3(clamp(this.player.x * 0.55, -3.5, 3.5), 0.75, clamp(this.player.z * 0.5, -2.5, 2.5));
      this.camTarget.lerp(want, clamp(dt * 5, 0, 1));
    }
    const sv = V3(0, 0, 0);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      sv.set(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(this.shakeAmp);
      if (this.shakeT <= 0) this.shakeAmp = 0;
    }
    const want = this.camTarget.clone().add(this.camOffset);
    this.camera.position.lerp(want, clamp(dt * 5.5, 0, 1)).add(sv);
    this.camera.lookAt(this.camera.position.clone().sub(this.camOffset).add(this.camLook).sub(sv));
    this.sky.position.copy(this.camera.position);
  }

  dispose() {
    this.finisher.stop();
    this.comic?.clear();
    this.comic?.layer.remove();
    this.drone?.stop();
    this.heart?.stop();
    this.g.ui.prologue = false;
    this.g.ui.el.paint.innerHTML = '';
    this.g.ui.clearFlash();
  }
}

// ------------------------------------------------------------------ tiện ích
function srgbArr(r, g, b) { const c = srgb(r, g, b); return [c.r, c.g, c.b]; }
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const lineDur = (line) => Math.max(4, line.split(' ').length * 0.32);
/** Hướng 8 phía theo thứ tự S,SW,W,NW,N,NE,E,SE (như _vec_to_dir8). */
export function dir8(x, z) {
  let deg = (Math.atan2(z, x) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return Math.round(((deg - 90 + 360) % 360) / 45) % 8;
}

/** Bụi lửa bay theo luồng khí nóng trên tranh (OpeningMotion của bản Godot). */
function drawMotes(cv, shot, elapsed, mag) {
  const c = cv.getContext('2d');
  const k = cv.width / 480;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, 480, 270);
  c.translate(240 * (1 - mag), 135 * (1 - mag));
  c.scale(mag, mag);
  for (let i = 0; i < 36; i++) {
    const t = (elapsed * (0.12 + 0.011 * (i % 9)) + i * 0.618034) % 1;
    const drift = Math.sin(t * 7 + i) * t * 9;
    let x, y, col = [255, 189, 105];
    if (shot === 0) { col = [221, 170, 255]; const a = i * 2.4 + t * 3.6, r = 52 - 44 * t; x = 160 + Math.cos(a) * r; y = 44 + Math.sin(a) * r; }
    else if (shot === 1) { x = 122 + ((i * 73) % 290) + drift; y = 165 - ((i * 31) % 94) - 80 * t; }
    else if (shot === 2) { col = [255, 227, 164]; x = 64 + ((i * 87) % 352) + drift; y = 194 - t * (78 + ((i * 29) % 109)); }
    else if (shot === 3) { const side = i % 2 === 0 ? 1 : -1; x = 240 + side * (139 - 48 * t) + drift + ((i * 13) % 17) - 8; y = 229 - t * (74 + ((i * 29) % 106)); }
    else if (i % 2 === 0) { col = [210, 152, 255]; const a = i * 2.3 + t * 3.4, r = 36 - 29 * t; x = 190 + Math.cos(a) * r; y = 115 + Math.sin(a) * r; }
    else { x = ((i * 137) % 470) + drift + 15 * t; y = 220 - t * (65 + ((i * 31) % 118)); }
    const a = Math.sin(Math.PI * t) * (0.42 + 0.21 * Math.sin(i + elapsed * 4.3));
    c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${Math.max(0, a)})`;
    c.beginPath();
    c.arc(x, y, 0.45 + 0.15 * (i % 3), 0, Math.PI * 2);
    c.fill();
  }
}

/** Tranh mở màn với ánh sáng động (chuyển từ shaders/opening_light.gdshader). */
class PaintingLight {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 480, 270, 0, -1, 1);
    this.tex = new THREE.Texture();
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.tex }, shot: { value: 0 }, mag: { value: 1 }, t: { value: 0 } },
      vertexShader: /* glsl */`
        uniform float mag; varying vec2 vUv;
        void main(){ vUv = uv; vec2 c = vec2(240.0,135.0); vec2 p = c + (position.xy - c) * mag; gl_Position = projectionMatrix * vec4(p, 0.0, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tex; uniform int shot; uniform float t; varying vec2 vUv;
        // phóng tranh 1280x720 lên màn hình lớn bằng Catmull-Rom (nét hơn lọc tuyến tính), rồi làm sắc nhẹ
        vec3 painting(vec2 uv){
          vec2 sz = vec2(textureSize(tex, 0)), p = uv * sz, c = floor(p - 0.5) + 0.5, f = p - c;
          vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
          vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
          vec2 a = (c - 1.0) / sz, b = (c + w2 / w12) / sz, d = (c + 2.0) / sz;
          vec3 r = texture2D(tex, vec2(b.x, a.y)).rgb * w12.x * w0.y + texture2D(tex, vec2(a.x, b.y)).rgb * w0.x * w12.y
            + texture2D(tex, b).rgb * w12.x * w12.y + texture2D(tex, vec2(d.x, b.y)).rgb * w3.x * w12.y + texture2D(tex, vec2(b.x, d.y)).rgb * w12.x * w3.y;
          r /= w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
          vec2 o = 1.0 / sz;
          vec3 soft = (texture2D(tex, uv + vec2(o.x, 0.0)).rgb + texture2D(tex, uv - vec2(o.x, 0.0)).rgb + texture2D(tex, uv + vec2(0.0, o.y)).rgb + texture2D(tex, uv - vec2(0.0, o.y)).rgb) * 0.25;
          return max(r + (r - soft) * 0.55, 0.0);
        }
        float falloff(vec2 p){ return 1.0 - smoothstep(0.0, 1.0, dot(p,p)); }
        void main(){
          vec2 p = vec2(vUv.x, 1.0 - vUv.y) * vec2(480.0, 270.0);
          vec3 c = painting(vUv);
          vec3 s = pow(c, vec3(1.0/2.2));
          float violet = smoothstep(0.05,0.31,s.b-s.g);
          float gold = smoothstep(0.11,0.52,s.r-s.b)*smoothstep(0.18,0.62,s.g);
          vec3 add = vec3(0.0);
          if (shot == 0) {
            vec2 q = p-vec2(160.0,44.0);
            float vortex = falloff(q/vec2(81.0,61.0));
            float wave = sin(dot(q,vec2(cos(t*1.9),sin(t*1.9)))*0.13+length(q)*0.20-t);
            add = vec3(0.65,0.28,1.0)*violet*(vortex*(0.2+0.17*wave)+0.09*(1.0+sin(t*2.3+p.y*0.07)));
          } else if (shot == 1) {
            float sparks = sin(t*5.1+p.y*0.16+p.x*0.06)*0.12+sin(t*7.4-p.x*0.21)*0.07;
            add = vec3(1.0,0.53,0.1)*gold*smoothstep(0.54,0.90,s.r)*(0.22+sparks);
          } else if (shot == 2) {
            float sun = falloff((p-vec2(279.0,76.0))/vec2(95.0,53.0));
            float blade = falloff((p-vec2(202.0,24.0))/vec2(15.0,36.0));
            float glint = 1.0-smoothstep(0.0,10.0,abs(p.y-70.0+fract(t*0.25)*112.0));
            add = vec3(1.0,0.74,0.32)*sun*(0.1+0.06*sin(t*1.55)) + vec3(1.0,0.94,0.73)*blade*glint*smoothstep(0.32,0.68,s.r)*0.64;
          } else if (shot == 3) {
            vec2 d = p-vec2(239.5,35.5);
            float r = length(d);
            float corona = smoothstep(20.4,22.8,r)*(1.0-smoothstep(23.0,51.0,r));
            float ray = sin(d.x*0.29+t*0.71)*sin(d.y*0.37-t*0.47);
            add = vec3(0.93,0.69,1.0)*corona*(0.073+0.039*ray+0.026*sin(t*1.8));
            float plume = smoothstep(97.0,222.0,p.y);
            float flame = 0.18*sin(p.y*0.18+t*5.3+p.x*0.12)+0.11*sin(p.x*0.32-t*7.2);
            add += vec3(1.0,0.53,0.14)*gold*plume*(0.17+flame);
            float crack = falloff((p-vec2(233.0,238.0))/vec2(92.0,45.0));
            add += vec3(0.55,0.26,0.9)*crack*(0.035+violet*0.42)*(0.58+0.42*sin(p.y*0.14+t*2.7));
          } else {
            vec2 q = p-vec2(190.0,115.0);
            float swirl = falloff(q/24.0);
            vec2 axis = vec2(cos(t*2.6),sin(t*2.6));
            float wave = sin(dot(q,axis)*0.34+length(q)*0.45-t*2.0);
            float surge = 0.5+0.5*sin(t*1.8-p.x*0.038+p.y*0.021);
            add = vec3(0.60,0.25,1.0)*violet*(0.22*surge+swirl*(0.26+0.22*wave));
            float bow = falloff((p-vec2(107.0,124.0))/vec2(35.0,66.0));
            float hammer = falloff((p-vec2(439.0,121.0))/vec2(31.0,30.0));
            add += vec3(1.0,0.72,0.22)*gold*(bow*(0.26+0.18*sin(t*2.2+p.y*0.09))+hammer*(0.24+0.2*sin(t*1.65)));
            float blade = falloff((p-vec2(338.0,115.0))/vec2(24.0,37.0));
            float glint = max(0.0,1.0-abs(fract(t*0.17)*125.0-p.y+55.0)/7.0);
            add += vec3(0.65,0.85,1.0)*blade*glint*smoothstep(0.48,0.84,s.g)*0.42;
          }
          gl_FragColor = vec4(pow(s + add, vec3(2.2)), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const geo = new THREE.PlaneGeometry(480, 270).translate(240, 135, 0);
    this.scene.add(new THREE.Mesh(geo, this.mat));
  }
  resize(w, h) { this.r.setSize(w, h, false); }
  setImage(img) { this.tex.image = img; this.tex.needsUpdate = true; }
  render(shot, mag, t) {
    this.mat.uniforms.shot.value = shot;
    this.mat.uniforms.mag.value = mag;
    this.mat.uniforms.t.value = t;
    this.r.render(this.scene, this.cam);
  }
  dispose() { this.r.dispose(); this.r.forceContextLoss(); }
}
