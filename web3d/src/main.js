// Tàn Dư Của Bình Minh — bản three.js, đợt 1: Rừng Dawnlight.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { preload, shared } from './materials.js';
import { buildWoods, ANCHORS, RECT } from './woods.js';
import { Player } from './player.js';
import { OctoShader } from './post.js';
import { lightAt, applyLight } from './daylight.js';

const Q = new URLSearchParams(location.search);
const CLOCK_SPEED = 2.0; // phút trong game mỗi giây
const CAM_OFFSET = new THREE.Vector3(0, 7.2, 13.8);
const CAM_LOOK = new THREE.Vector3(0, 1.1, -1.5);

const IMAGES = [
  'anim8/kael.png', 'env/bush.png', 'env/fern.png', 'env/flower.png', 'env/rock.png', 'env/rock2.png', 'env/stone.png', 'env/sign.png',
  'hd2d/octo/pine_0.png', 'hd2d/octo/pine_1.png', 'hd2d/octo/pine_2.png', 'hd2d/octo/pine_3.png', 'hd2d/octo/grass_clump.png',
  'hd2d/octo/tower_ruin.png', 'hd2d/octo/patrol_corpse.png',
];

async function start() {
  await preload(IMAGES);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
  const dpr = Number(Q.get('dpr')) || Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x888888, 0.01);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.3, 400);

  // trời: bán cầu chuyển màu đỉnh -> chân trời
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, h), 1.0); }',
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), skyMat);
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const amb = new THREE.AmbientLight(0xffffff, 1);
  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a4a2a, 0.5);
  scene.add(amb, hemi);

  const woods = buildWoods(scene);
  const spawn = ANCHORS[Q.get('at') || 'village_spawn'] || ANCHORS.village_spawn;
  const player = new Player(scene, woods.world, Number(Q.get('x') ?? spawn.x - 2.0), Number(Q.get('z') ?? spawn.y));
  const glow = new THREE.PointLight(0xffda9c, 0, 4.6, 1.4);
  scene.add(glow);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  const post = new ShaderPass(OctoShader);
  composer.addPass(post);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    post.uniforms.px.value.set(1 / innerWidth, 1 / innerHeight);
    shared.uCutR.value = 95 * dpr * (innerHeight / 720);
  };
  addEventListener('resize', resize);
  resize();

  let minutes = Number(Q.get('t') ?? 450);
  addEventListener('keydown', (e) => { if (e.code === 'KeyT') minutes += 60; });
  const clockEl = document.getElementById('clock');
  const focus = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function step(dt, time, draw = true) {
    minutes += dt * CLOCK_SPEED;
    player.update(dt, camera);
    // camera bám Kael, kẹp trong bản đồ để không lộ mép
    focus.set(
      Math.min(RECT.x1 - 5.5, Math.max(RECT.x0 + 5.5, player.pos.x)),
      player.pos.y * 0.6,
      Math.min(RECT.z1 - 6, Math.max(RECT.z0 + 7, player.pos.z)),
    );
    camera.position.copy(focus).add(CAM_OFFSET);
    camera.lookAt(tmp.copy(focus).add(CAM_LOOK));
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);

    const d = lightAt(minutes);
    applyLight(d, { sun, amb, hemi, fog, sky: skyMat, post, glow });
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(sun.userData.dir, -40);
    glow.position.copy(player.pos).add(tmp.set(0, 1.6, 1.3));
    for (const s of woods.shafts) s.uniforms.strength.value = d.day;

    // vị trí Kael trên màn hình (pixel bộ đệm) cho lỗ nhìn xuyên qua cây/vách che
    tmp.copy(player.pos).add(new THREE.Vector3(0, 0.85, 0)).project(camera);
    const W = renderer.domElement.width, H = renderer.domElement.height;
    shared.uPlayerScr.value.set((tmp.x * 0.5 + 0.5) * W, (tmp.y * 0.5 + 0.5) * H);
    shared.uPlayerZ.value = player.pos.z;
    shared.uPlayerPos.value.copy(player.pos);
    shared.uTime.value = time;
    post.uniforms.uTime.value = time;

    const hh = Math.floor(((minutes % 1440) + 1440) % 1440 / 60), mm = Math.floor(((minutes % 60) + 60) % 60);
    clockEl.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    if (draw) composer.render(dt);
  }

  document.getElementById('load').style.opacity = 0;
  setTimeout(() => document.getElementById('load').remove(), 700);

  // Chế độ kiểm tra: ?shot dừng vòng lặp, chỉ vẽ khi được gọi (cho ảnh chụp tự động)
  window.__game = { player, woods, step, camera, renderer, setTime: (m) => { minutes = m; } };
  if (Q.has('shot')) { step(0.016, 1.0); window.__ready = true; return; }
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt, now / 1000);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

start().catch((e) => {
  console.error(e);
  document.getElementById('load').textContent = 'Lỗi tải game: ' + e.message;
});
