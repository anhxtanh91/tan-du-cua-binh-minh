// Lõi game: renderer, hậu kỳ Octopath, vòng lặp, đồng hồ game (chờ / tween), chuyển cảnh.
import { pad } from './gamepad.js';
import { MOBILE, touch } from './touch.js';
import { Quality } from './quality.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { OctoShader } from '../post.js';
import { shared } from '../materials.js';
import { Echo } from './soi.js';
import { UI } from './ui.js';

export const Q = new URLSearchParams(location.search);

const EASE = {
  linear: (t) => t,
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  out: (t) => 1 - Math.pow(1 - t, 2.4),
  in: (t) => t * t * t,
};

class Game {
  slow = 1; real = 0;
  init() {
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
    this.dpr = Number(Q.get('dpr')) || Math.min(devicePixelRatio, MOBILE ? 1.1 : 1.5);
    renderer.setPixelRatio(this.dpr);
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = MOBILE ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.body.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    this.renderer = renderer;
    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.echo = new Echo(this.composer, this.renderPass));      // cho mặt nước soi bóng
    this.composer.addPass(new OutputPass());
    this.post = new ShaderPass(OctoShader);
    this.composer.addPass(this.post);
    for (const p of this.composer.passes) if (p._fsQuad) p._fsQuad._mesh.frustumCulled = false;      // tấm phủ màn hình không nằm trong thế giới, đừng nâng theo mặt đất (bend.js)
    this.ui = new UI();
    this.ui.sleep = (s) => this.wait(s);
    this.time = 0;        // giây trong game (chạy cả khi đang hội thoại)
    this.waits = [];
    this.tweens = [];
    this.keys = new Set();
    this.pressed = new Set(); // phím vừa nhấn trong khung hình này
    this.mouse = { left: false, right: false, at: null };   // at: con chuột ở đâu trên màn hình (điểm ảnh), null khi chưa động tới
    addEventListener('mousemove', (e) => { this.mouse.at = { x: e.clientX, y: e.clientY }; });
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; });
    renderer.domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.left = true; this.pressed.add('Mouse0'); }
      if (e.button === 2) { this.mouse.right = true; this.pressed.add('Mouse2'); }
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.left = false; if (e.button === 2) this.mouse.right = false; });
    addEventListener('resize', () => this.resize());
    this.resize();
    pad.init(this);
    touch.init(this);
    this.quality = new Quality(this);
  }

  resize() {
    this.renderer.setSize(innerWidth, innerHeight);
    this.composer.setSize(innerWidth, innerHeight);
    this.post.uniforms.px.value.set(1 / innerWidth, 1 / innerHeight);
    shared.uCutR.value = 95 * this.dpr * (innerHeight / 720);
    if (this.cur?.camera) { this.cur.camera.aspect = innerWidth / innerHeight; this.cur.camera.updateProjectionMatrix(); }
  }

  /** Đổi độ nét khi đang chơi (engine/quality.js). */
  setDpr(v) {
    if (v === this.dpr) return;
    this.dpr = v;
    this.renderer.setPixelRatio(v); this.composer.setPixelRatio(v);
    this.resize();
  }

  /** Chờ `s` giây đồng hồ game. */
  wait(s) { return new Promise((res) => this.waits.push({ at: this.time + s, res })); }

  /** Tween một thuộc tính số / Vector3 / Color của obj. Trả về Promise. */
  tween(obj, key, to, dur, ease = 'sine') {
    const from = obj[key]?.clone ? obj[key].clone() : obj[key];
    return new Promise((res) => this.tweens.push({ obj, key, from, to, dur: Math.max(1e-4, dur), t: 0, ease: EASE[ease] || EASE.sine, res }));
  }
  /** Gọi fn(v) với v chạy từ a tới b trong dur giây. */
  tweenFn(fn, a, b, dur, ease = 'sine') {
    const o = { v: a };
    const p = this.tween(o, 'v', b, dur, ease);
    o.__fn = fn;
    this.tweens[this.tweens.length - 1].fn = fn;
    return p;
  }

  /** F2 khi chưa ở trong làng: mở thẳng Chương 1 trong chế độ xây dựng. */
  async edit() {
    if (this.opening || this.loading) return;
    this.opening = true;
    const el = document.createElement('div');
    el.textContent = 'Đang mở chế độ xây dựng…';
    el.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:#0b0d12;color:#efe6d0;font:20px Segoe UI,Noto Sans,sans-serif';
    document.body.appendChild(el);
    try { await this.go(this.scenes.chapter1, { edit: true }); } finally { this.opening = false; el.remove(); }
  }

  async go(SceneClass, args = {}) {
    if (this.loading) return;
    this.loading = true;
    this.slow = 1;
    const ui = this.ui;
    // Màn che kín từ trước khi dọn cảnh cũ tới khi cảnh mới dựng xong, để lúc tải không lộ lại cảnh cũ
    const cover = this.cur ? await this.cover() : null;
    this.cur?.dispose?.();
    this.cur = null;
    this.waits = [];
    this.tweens = [];
    let s;
    for (;;) {
      try {
        s = new SceneClass(this, args);
        await s.load?.();
        break;
      } catch (e) {
        if (!cover) { this.loading = false; throw e; }
        console.error(e);
        await cover.retry();
      }
    }
    this.cur = s;
    this.loading = false;
    this.renderPass.scene = s.scene;
    this.renderPass.camera = s.camera;
    this.resize();
    s.start?.();
    ui.root.style.visibility = 'visible';
    cover?.done();
  }

  /** Màn đen "Đang tải…" phủ kín cửa sổ; trả về khi đã che hết. */
  async cover() {
    const el = document.createElement('div');
    el.id = 'cover';
    el.textContent = 'Đang tải…';
    el.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#050208;color:#efe6d0;font:20px Segoe UI,Noto Sans,sans-serif;opacity:0;transition:opacity .5s';
    document.body.appendChild(el);
    void el.offsetWidth;
    el.style.opacity = 1;
    await new Promise((r) => setTimeout(r, 550));
    return {
      done() { el.style.opacity = 0; el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 600); },
      retry: () => new Promise((res) => {
        el.textContent = 'Mất kết nối khi tải màn tiếp theo. Bấm chuột hoặc phím bất kỳ để tải lại.';
        const go = () => { removeEventListener('keydown', go); el.removeEventListener('click', go); el.textContent = 'Đang tải…'; res(); };
        addEventListener('keydown', go);
        el.addEventListener('click', go);
      }),
    };
  }

  /** Che màn hình và dừng game giữa cảnh để chờ tải nốt thứ gì; trả về màn che, gọi done() là chạy tiếp. */
  async freeze() {
    this.frozen = true;
    const cover = await this.cover();
    return { done: () => { this.frozen = false; this.keys.clear(); cover.done(); } };
  }

  /** real: giây thật; slow: thời gian trong cảnh chạy nhanh bao nhiêu (đòn kết liễu trùm quay chậm). */
  step(real, draw = true) {
    if (this.frozen) return;
    this.real = real;
    const dt = real * this.slow;
    this.time += dt;
    shared.uTime.value = this.time;
    this.post.uniforms.uTime.value = this.time;
    for (let i = this.waits.length - 1; i >= 0; i--) if (this.time >= this.waits[i].at) { const w = this.waits.splice(i, 1)[0]; w.res(); }
    const paused = this.ui.busy;
    if (!paused) {
      for (let i = this.tweens.length - 1; i >= 0; i--) {
        const tw = this.tweens[i];
        tw.t += dt;
        const k = tw.ease(Math.min(1, tw.t / tw.dur));
        if (tw.from?.clone) {
          tw.obj[tw.key].copy(tw.from).lerp(tw.to, k);
        } else tw.obj[tw.key] = tw.from + (tw.to - tw.from) * k;
        if (tw.fn) tw.fn(tw.obj[tw.key]);
        if (tw.t >= tw.dur) { this.tweens.splice(i, 1); tw.res(); }
      }
    }
    if (this.cur) {
      this.cur.update(dt, paused);
      if (draw && !this.cur.still) this.composer.render(dt);
    }
    this.pressed.clear();
  }

  run() {
    if (Q.has('shot')) { window.__ready = true; return; }
    let last;
    const loop = (now) => {
      const dt = last === undefined ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (touch.blocked) { requestAnimationFrame(loop); return; }      // điện thoại đang cầm dọc: đứng yên chờ xoay ngang
      requestAnimationFrame(loop);      // hẹn khung sau trước đã: một khung hình lỗi thì cũng không treo cả game
      this.step(dt);
      this.quality.tick(now);
    };
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------ tiện ích nhập liệu
  down(...codes) { return codes.some((c) => this.keys.has(c)); }
  hit(...codes) { return codes.some((c) => this.pressed.has(c)); }
  axis() {
    if (pad.move.x || pad.move.z) return { x: pad.move.x, z: pad.move.z };
    return {
      x: (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0),
      z: (this.down('KeyS', 'ArrowDown') ? 1 : 0) - (this.down('KeyW', 'ArrowUp') ? 1 : 0),
    };
  }
}

export const game = new Game();
window.__game = game;
