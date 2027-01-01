// Thời tiết ngoài trời: nắng, nhiều mây, mưa, giông có sét. Trời tự đổi ngẫu nhiên khi chơi; trong F2 chọn tay để xem thử.
// Chỉ là khung cảnh và âm thanh: không đổi máu, tốc độ, nhiệm vụ, và không ghi vào bản lưu.
import * as THREE from 'three';
import { shared } from '../materials.js';
import { RainSound, thunder } from '../engine/audio.js';
import { Color, Vector3 } from '../ch1/gd.js';

export const SKIES = { auto: 'Ngẫu nhiên', clear: 'Trời quang', cloud: 'Nhiều mây', rain: 'Mưa', storm: 'Giông sét' };
// dark: trời tối đi, rain: độ dày hạt, wind: gió tạt; secs: kéo dài (giây chơi); next: [trời kế tiếp, tỉ lệ]
const KIND = {
  clear: { dark: 0, rain: 0, wind: 0.6, secs: [240, 480], next: [['cloud', 7], ['rain', 2], ['storm', 1]] },
  cloud: { dark: 0.5, rain: 0, wind: 1.2, secs: [45, 100], next: [['rain', 2], ['storm', 1], ['clear', 7]] },
  rain: { dark: 0.75, rain: 0.6, wind: 1.6, secs: [90, 190], next: [['clear', 6], ['cloud', 3], ['storm', 1]] },
  storm: { dark: 1, rain: 1, wind: 4.2, secs: [80, 160], next: [['rain', 2], ['cloud', 4], ['clear', 4]] },
};
const FIRST = [150, 330];                      // lần đổi trời đầu tiên sau khi vào chơi
const DROPS = 1500, BOX = new THREE.Vector3(34, 15, 30), SPLASH = 170;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => { let r = Math.random() * list.reduce((s, [, w]) => s + w, 0); return list.find(([, w]) => (r -= w) < 0)[0]; };
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);

// giọt mưa chạm đất: bốn khung 12x8, vẽ từng điểm ảnh
const SPLAT = [
  ['............', '............', '............', '............', '.....ww.....', '.....ww.....', '....wbbw....', '............'],
  ['............', '............', '.....w......', '...w....w...', '....w..w....', '....bwwb....', '...b....b...', '....bbbb....'],
  ['............', '...w....w...', '............', '..w......w..', '............', '..b.bbbb.b..', '.b........b.', '..bb.bb.bb..'],
  ['............', '............', '.w........w.', '............', '............', '.b..b..b..b.', '............', '..b..b..b...'],
];

export class Weather {
  constructor(ch) {
    this.ch = ch;
    this.kind = 'clear';
    this.fixed = 'auto';
    this.left = rand(...FIRST);
    this.dark = this.rain = 0;                 // mức đang hiện, đổi từ từ
    this.wet = 0;
    this.wind = 0.6;
    this.flash = 0;
    this.pulses = [];
    this.wait = 6;
    this.t = 0;
    this.booms = [];
    this.sound = new RainSound();
  }
  /** Chọn tay từ chế độ xây dựng; 'auto' trả về ngẫu nhiên. */
  force(kind) {
    this.fixed = kind;
    if (kind === 'auto') this.go('clear', rand(...FIRST)); else this.go(kind);
    this.wait = 1.2;
  }
  go(kind, secs = rand(...KIND[kind].secs)) { this.kind = kind; this.left = secs; this.wait = rand(4, 8); }

  update(dt, pos, out, preview = false) {
    const h = this.ch.host, sail = !!this.ch.harbour?.voyage, busy = !preview && ((h._cinematic_lock && !sail) || this.ch.hud.is_busy());
    if (this.fixed === 'auto' && !preview && !busy && dt > 0 && (this.left -= dt) <= 0) this.go(pick(KIND[this.kind].next));
    // đang xây mà để "Ngẫu nhiên" thì trời quang cho dễ nhìn
    const K = KIND[preview && this.fixed === 'auto' ? 'clear' : this.kind], w = 1 - Math.exp(-dt / (preview ? 0.5 : 3.5));
    this.dark += (K.dark - this.dark) * w;
    this.rain += (K.rain - this.rain) * w;
    if (this.rain < 0.004 && !K.rain) this.rain = 0;
    this.wind += (K.wind - this.wind) * w;
    this.wet = Math.min(1, Math.max(0, this.wet + dt * (this.rain > 0.1 ? this.rain / (preview ? 2 : 14) : preview ? -0.5 : -1 / 45)));      // mưa một lúc mới ướt, tạnh rồi khô dần
    shared.uWet.value = out ? this.wet : 0;
    shared.uSwell.value = 0.85 + this.wind * 0.2;
    this.t += dt;
    this.sound.set(this.rain, !out);
    if (this.rain && !this.mesh) this.build();
    if (this.mesh) { this.mesh.visible = this.splash.visible = out && this.rain > 0; if (this.mesh.visible) { this.fall(pos); this.splat(dt, pos, preview); } }

    if (this.kind === 'storm' && K === KIND.storm && dt > 0 && this.rain > 0.5 && (this.wait -= dt) <= 0) {
      this.wait = rand(7, 16);
      const near = out && !busy && !sail && Math.random() < 0.6;
      this.pulses = [[0, near ? 1 : 0.45], [0.13, near ? 0.7 : 0.3]].map(([t, a]) => ({ t, a }));
      if (!near || !this.strike(pos)) this.booms.push({ t: rand(0.9, 2.2), near: 0 });
    }
    this.flash *= Math.exp(-dt * 9);
    this.pulses = this.pulses.filter((p) => { if ((p.t -= dt) > 0) return true; this.flash = Math.max(this.flash, p.a); return false; });
    this.booms = this.booms.filter((b) => {
      if ((b.t -= dt) > 0) return true;
      thunder(b.near, out ? 1 : 0.4);
      if (b.near && !preview) h._shake(0.16, 0.35);
      return false;
    });
    if (this.bolt && (this.bolt.life -= dt) <= 0) this.endBolt();
    else if (this.bolt) { const k = this.bolt.life / 0.34; this.bolt.mat.opacity = k > 0.75 || (k < 0.6 && k > 0.25) ? 1 : 0.35; this.bolt.lamp.n.e = 9 * k; }
  }

  /** Ánh sáng ngoài trời d (daylight.js) khi trời xấu và khi sét chớp; trả về bản sao. */
  tint(d) {
    const k = this.dark, f = this.flash, o = { ...d };
    if (k < 0.002 && f < 0.004) return o;
    const grey = mix([0.10, 0.12, 0.17], [0.50, 0.55, 0.61], d.day);
    o.sun_e = d.sun_e * (1 - (0.3 + 0.36 * d.day) * k) + f * 1.3;
    o.sun_col = mix(mix(d.sun_col, [0.74, 0.82, 0.94], k * 0.75), [0.86, 0.9, 1], Math.min(1, f * 1.4));
    o.amb_col = mix(d.amb_col, mix([0.13, 0.16, 0.26], [0.42, 0.48, 0.57], d.day), k * 0.7);
    o.amb_e = d.amb_e * (1 + (0.45 - 0.35 * d.day) * k) + f * 0.6;
    o.fog_col = mix(mix(d.fog_col, grey, k * 0.85), [0.8, 0.86, 1], f * 0.15);
    o.fog_d = d.fog_d * (1 + 0.55 * k) + 0.004 * this.rain;
    o.sky_top = mix(mix(d.sky_top, grey.map((v) => v * 0.62), k), [0.75, 0.8, 1], f * 0.6);
    o.sky_hor = mix(mix(d.sky_hor, grey, k), [0.9, 0.92, 1], f * 0.6);
    o.warmth = d.warmth * (1 - k) - 0.015 * k;
    o.grade = mix(d.grade, d.grade.map((v, i) => v * [0.93, 0.98, 1.06][i]), k);
    return o;
  }

  // ------------------------------------------------------------ mưa
  build() {
    const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(DROPS * 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    this.u = { t: { value: 0 }, mid: { value: new THREE.Vector3() }, box: { value: BOX }, wind: { value: new THREE.Vector2() }, off: { value: new THREE.Vector2() }, amount: { value: 0 }, tone: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute vec4 seed; uniform float t, amount; uniform vec3 mid, box; uniform vec2 wind, off; varying float vA; varying float vY;
        void main() {
          float speed = 15.0 + seed.w * 5.0;
          vec3 v = vec3(wind.x, -speed, wind.y);
          // hạt neo theo thế giới, quấn vòng quanh chỗ đang nhìn: đi lại thì mưa không bám theo người
          vec3 p = seed.xyz * box + vec3(off.x, -speed * t, off.y);
          vec3 lo = mid - vec3(box.x * 0.5, 2.5, box.z * 0.6);
          p = lo + mod(p - lo, box);
          vec3 dir = normalize(v), side = normalize(cross(dir, cameraPosition - p));
          float len = 0.42 + seed.w * 0.38;
          p += -dir * position.y * len + side * position.x * 0.022;
          vA = step(fract(seed.w * 7.31), amount) * (0.45 + 0.55 * fract(seed.w * 13.7)) * smoothstep(5.0, 11.0, distance(p, cameraPosition));   // hạt sát máy quay thì bỏ, kẻo thành vệt to
          vY = position.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 tone; varying float vA; varying float vY;
        void main() { gl_FragColor = vec4(tone, vA * 0.68 * (1.0 - floor(vY * 4.0) / 4.0)); }`,
    });
    const scene = this.ch.scene;
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    scene.add(this.mesh);

    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = 48; cv.height = 8;
    SPLAT.forEach((f, i) => f.forEach((row, y) => [...row].forEach((s, x) => { if (s !== '.') { c.fillStyle = s === 'w' ? '#f2f8ff' : '#a9c4da'; c.fillRect(i * 12 + x, y, 1, 1); } })));
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
    const sg = new THREE.PlaneGeometry(0.42, 0.28).translate(0, 0.07, 0);
    this.frame = new THREE.InstancedBufferAttribute(new Float32Array(SPLASH), 1);
    sg.setAttribute('frame', this.frame);
    const sm = this.splashMat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0.6 });
    sm.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float frame;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x + frame) / 4.0, uv.y);');
    };
    this.splash = new THREE.InstancedMesh(sg, sm, SPLASH);
    this.splash.frustumCulled = false;
    this.splash.renderOrder = 5;
    this.spots = Array.from({ length: SPLASH }, () => ({ t: Math.random() * 0.36, x: 0, y: -99, z: 0 }));
    scene.add(this.splash);
    this.M = new THREE.Matrix4();
    this.tilt = new THREE.Matrix4().makeRotationX(-0.5);
  }
  fall(pos) {
    const u = this.u, day = this.ch.host.light?.day ?? 1, w = Math.sin(this.t * 0.37) * 0.35 + 1;
    u.t.value = this.t % 4096;
    u.mid.value.copy(pos);
    u.wind.value.set(this.wind * w, this.wind * 0.25);
    // cộng dồn quãng gió tạt, kẻo gió đổi tốc độ là cả màn mưa nhảy chỗ
    const dt = this.t - (this.last ?? this.t); this.last = this.t;
    u.off.value.x = (u.off.value.x + u.wind.value.x * dt) % BOX.x; u.off.value.y = (u.off.value.y + u.wind.value.y * dt) % BOX.z;
    u.amount.value = this.rain;
    const l = 0.16 + 0.5 * day + this.flash * 0.6;
    u.tone.value.setRGB(l * 0.84, l * 0.94, l * 1.08);
    this.splashMat.color.setRGB(l * 1.1, l * 1.15, l * 1.2);
  }
  /** Hạt vỡ trên mặt đất, mặt nước quanh chỗ đang nhìn. */
  splat(dt, pos, preview) {
    const { spots, M, tilt } = this, ph = this.ch.physics, T = this.ch.map.terrain, wide = preview ? 1.5 : 1;
    spots.forEach((s, i) => {
      s.t += dt;
      if (s.t > 0.36) {
        s.t %= 0.36;
        s.x = pos.x + rand(-14, 14) * wide; s.z = pos.z + rand(-13, 8) * wide;
        const e = T.sample(s.x, s.z), y = i < SPLASH * this.rain ? (e?.wet ? e.lev : ph.groundAt(s.x, s.z, pos.y, 1.5)) : null;
        s.y = y ?? -99;
      }
      this.frame.setX(i, Math.min(3, Math.floor(s.t / 0.09)));
      this.splash.setMatrixAt(i, M.copy(tilt).setPosition(s.x, s.y + 0.03, s.z));
    });
    this.frame.needsUpdate = true;
    this.splash.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ sét
  /** Chỗ trống dưới trời để sét đánh: phía xa trong khung hình, cách Kael ít nhất 7 m, không nằm dưới mái nhà. */
  target(pos) {
    const ph = this.ch.physics;
    for (let n = 0; n < 14; n++) {
      const a = rand(-1.15, 1.15), r = rand(7, 11), x = pos.x + Math.sin(a) * r, z = pos.z - Math.cos(a) * r, y = ph.groundAt(x, z, pos.y, 1.5);
      if (y !== null && [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.6], [0, -1.4]].every(([i, j]) => (ph.groundAt(x + i, z + j, pos.y, 25) ?? y) < y + 1.2)) return { x, y, z, r };
    }
    return null;
  }
  /** Tia sét đánh xuống đất; trả về false nếu quanh đây không có chỗ trống. */
  strike(pos) {
    this.endBolt();
    const at = this.target(pos);
    if (!at) return false;
    const { x, y, z, r } = at;
    const P = [], I = [], cam = this.ch.camera.position, face = new THREE.Vector3(cam.x - x, 0, cam.z - z).normalize(), side = new THREE.Vector3(face.z, 0, -face.x);
    const line = (from, to, w0, w1, seg, jit) => {
      const pts = [];
      for (let i = 0; i <= seg; i++) { const k = i / seg, j = i && i < seg ? rand(-jit, jit) : 0; pts.push([from[0] + (to[0] - from[0]) * k + j, from[1] + (to[1] - from[1]) * k + (i && i < seg ? rand(-0.2, 0.2) : 0), w0 + (w1 - w0) * k]); }
      for (let i = 0; i < seg; i++) {
        const [ax, ay, aw] = pts[i], [bx, by, bw] = pts[i + 1], n = P.length / 3;
        for (const [px, py] of [[ax - aw, ay], [ax + aw, ay], [bx - bw, by], [bx + bw, by]]) P.push(x + side.x * px, y + py, z + side.z * px);
        I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
      return pts;
    };
    const main = line([rand(-3, 3), 19], [0, 0], 0.2, 0.09, 15, 0.75);
    for (const i of [3, 6, 8, 11]) if (Math.random() < 0.8) { const [bx, by] = main[i], s = Math.random() < 0.5 ? -1 : 1, l = rand(1.4, 3.6); line([bx, by], [bx + s * l, by - l * rand(0.7, 1.3)], 0.07, 0.015, 5, 0.35); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.6, 6), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 7;
    this.ch.scene.add(mesh);
    const lamp = { n: { col: [0.72, 0.82, 1], e: 9, r: 15, att: 1 }, placed: true, pos: new THREE.Vector3(x, y + 1.6, z) };
    this.ch.world.lights.push(lamp);
    this.bolt = { mesh, mat, lamp, life: 0.34, x, z };
    this.ch.host._spawn_hit_burst_3d(new Vector3(x, y + 0.35, z), new Color(0.9, 1.0, 1.5, 1), 2.2, new Color(0.7, 0.8, 1), 14);
    this.booms.push({ t: 0.12 + r * 0.02, near: 1 });
    return true;
  }
  endBolt() {
    if (!this.bolt) return;
    const { mesh, mat, lamp } = this.bolt, L = this.ch.world.lights, i = L.indexOf(lamp);
    mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose();
    if (i >= 0) L.splice(i, 1);
    this.bolt = null;
  }
  dispose() { this.endBolt(); this.sound.stop(); shared.uWet.value = 0; }
}
