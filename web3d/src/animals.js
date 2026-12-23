// Thú nhỏ sống trong thế giới mở: chó, mèo trong làng; chim sẻ trên đường (bay đi khi có người tới);
// sóc quanh gốc cây trong rừng (thấy người thì chạy tới thân cây và leo lên).
// Sprite: assets/hd2d/animals/*.png (tools/gen_animals.py) và chim sẻ hd2d/notice/sparrow.png.
import * as THREE from 'three';
import { SheetSprite } from './engine/sprite.js';

export const ANIMAL_SHEETS = [
  'hd2d/animals/dog.png', 'hd2d/animals/cat_grey.png', 'hd2d/animals/cat_orange.png',
  'hd2d/animals/squirrel.png', 'hd2d/notice/sparrow.png',
];

// khung hình (chỉ số ô trong sheet) và tốc độ phát
const ANIM = {
  dog: { stand: [[0, 1], 2], walk: [[2, 3, 4, 5], 8], run: [[6, 7, 8, 9], 14], sit: [[10, 11], 4], sniff: [[12, 13], 3],
    sleep: [[14, 15], 1], bark: [[16], 1], lie: [[17], 1] },
  cat: { stand: [[0, 1], 2], walk: [[2, 3, 4, 5], 7], run: [[6, 7, 8, 9], 14], sit: [[10, 11], 1.5], groom: [[12, 13], 3],
    sleep: [[14, 15], 0.8], stretch: [[16], 1] },
  squirrel: { sit: [[0, 1], 3], hop: [[2, 3, 4, 5], 12], climb: [[6, 7], 8], cling: [[6], 1], look: [[8], 1] },
  bird: { peck: [[0, 1, 2, 1], 6], idle: [[0], 1], fly: [[3, 4, 5, 4], 14], glide: [[6], 1] },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

class Critter {
  constructor(zoo, kind, sheet, frames, px, x, z) {
    this.zoo = zoo;
    this.kind = kind;
    this.spr = new SheetSprite(sheet, { hf: frames, vf: 1, px, shaded: true, shadow: true });
    // chân chạm đáy ô
    this.spr.mesh.position.y = this.spr.ch * 0.5 * px;
    zoo.group.add(this.spr.root);
    this.pos = new THREE.Vector3(x, 0, z);
    this.home = new THREE.Vector2(x, z);
    this.pos.y = zoo.ground(x, z, 2) ?? 0;
    this.anim = null;
    this.at = 0;
    this.state = '';
    this.t = 0;
    this.target = null;
    this.speed = 0;
  }

  play(name) {
    if (this.anim !== name) { this.anim = name; this.at = 0; }
  }

  set(state, t) { this.state = state; this.t = t; }

  /** đi về phía target, trả về true khi tới */
  moveTo(dt, speed, stopAt = 0.15) {
    const dx = this.target.x - this.pos.x, dz = this.target.y - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < stopAt) return true;
    const s = Math.min(d, speed * dt);
    const nx = this.pos.x + (dx / d) * s, nz = this.pos.z + (dz / d) * s;
    const h = this.zoo.ground(nx, nz, this.pos.y);
    // không trèo bậc cao, không rơi xuống vực: đổi hướng
    if (h === null || Math.abs(h - this.pos.y) > 0.45) { this.target = null; return true; }
    this.pos.set(nx, h, nz);
    if (Math.abs(dx) > 0.02) this.spr.setFlip(dx < 0);
    return false;
  }

  wanderTarget(r) {
    const a = Math.random() * Math.PI * 2, d = rnd(r * 0.3, r);
    return new THREE.Vector2(this.home.x + Math.cos(a) * d, this.home.y + Math.sin(a) * d);
  }

  distKael() { const k = this.zoo.kael; return Math.hypot(k.x - this.pos.x, k.z - this.pos.z); }
  faceKael() { this.spr.setFlip(this.zoo.kael.x < this.pos.x); }

  draw(dt) {
    const [fr, fps] = ANIM[this.kind][this.anim] || ANIM[this.kind][Object.keys(ANIM[this.kind])[0]];
    this.at += dt * fps;
    this.spr.setFrameIndex(fr[Math.floor(this.at) % fr.length]);
    this.spr.root.position.copy(this.pos);
  }
}

/** Chó: lang thang quanh nhà, đánh hơi, ngồi vẫy đuôi; thấy Kael thì chạy lại ngồi vẫy đuôi, thỉnh thoảng sủa; đêm nằm ngủ. */
class Dog extends Critter {
  constructor(zoo, x, z) { super(zoo, 'dog', 'hd2d/animals/dog.png', 18, 0.026, x, z); this.set('idle', rnd(1, 3)); }
  update(dt) {
    this.t -= dt;
    const night = this.zoo.night, dk = this.distKael();
    if (night && this.state !== 'sleep' && this.state !== 'greet') { this.set('sleep', rnd(30, 90)); }
    if (!night && this.state === 'sleep') this.set('idle', 1);
    if (dk < 4 && this.state !== 'greet' && (!night || dk < 1.6)) this.set('greet', rnd(5, 9));
    switch (this.state) {
      case 'sleep': this.play(dk < 2.2 ? 'lie' : 'sleep'); if (dk < 2.2) this.faceKael(); break;
      case 'greet': {
        const k = this.zoo.kael;
        const away = Math.hypot(k.x - this.home.x, k.z - this.home.y);
        if (dk > 1.4 && away < 9) {
          this.target = new THREE.Vector2(k.x, k.z);
          this.play(dk > 3 ? 'run' : 'walk');
          this.moveTo(dt, dk > 3 ? 4.2 : 1.6, 1.3);
        } else {
          this.faceKael();
          if (this.barkT > 0) { this.barkT -= dt; this.play('bark'); } else {
            this.play('sit');
            if (Math.random() < dt * 0.25) { this.barkT = 0.35; this.zoo.say?.('bark', this.pos); }
          }
        }
        if (dk > 6 || away > 9) this.set('home', 0);
        if (this.t < 0 && dk > 2.5) this.set('home', 0);
        break;
      }
      case 'home':
        this.target = this.home.clone();
        this.play('walk');
        if (this.moveTo(dt, 1.4, 0.5)) this.set('idle', rnd(2, 4));
        break;
      case 'walk':
        if (!this.target) this.target = this.wanderTarget(5);
        this.play('walk');
        if (this.moveTo(dt, 1.3) || this.t < 0) this.set(pick(['idle', 'sniff', 'sit', 'walk']), rnd(2, 6));
        break;
      default: // idle / sniff / sit
        this.play(this.state === 'idle' ? 'stand' : this.state);
        if (this.t < 0) { this.target = null; this.set(pick(['walk', 'walk', 'sniff', 'sit', 'idle']), rnd(3, 7)); }
    }
    this.draw(dt);
  }
}

/** Mèo: đi chậm, ngồi liếm chân, ngủ cả ban ngày; Kael lại gần thì vọt chạy ra xa rồi ngồi lại. */
class Cat extends Critter {
  constructor(zoo, x, z, color) { super(zoo, 'cat', `hd2d/animals/cat_${color}.png`, 17, 0.022, x, z); this.set('sit', rnd(2, 5)); }
  update(dt) {
    this.t -= dt;
    const dk = this.distKael();
    if (dk < 2.3 && this.state !== 'flee') {
      const k = this.zoo.kael;
      const ax = this.pos.x - k.x, az = this.pos.z - k.z, l = Math.hypot(ax, az) || 1;
      this.target = new THREE.Vector2(this.pos.x + (ax / l) * 4.5, this.pos.z + (az / l) * 4.5);
      this.set('flee', 2.2);
    }
    switch (this.state) {
      case 'flee':
        this.play('run');
        if (!this.target || this.moveTo(dt, 4.6) || this.t < 0) { this.home.set(this.pos.x, this.pos.z); this.set('groom', rnd(3, 6)); }
        break;
      case 'walk':
        if (!this.target) this.target = this.wanderTarget(4);
        this.play('walk');
        if (this.moveTo(dt, 0.8) || this.t < 0) this.set(pick(['sit', 'groom', 'sleep', 'walk']), rnd(4, 9));
        break;
      case 'sleep':
        this.play('sleep');
        if (this.t < 0) this.set('stretch', 1.2);
        break;
      default: // sit / groom / stretch
        this.play(this.state);
        if (this.t < 0) {
          this.target = null;
          const night = this.zoo.night;
          this.set(this.state === 'stretch' ? 'walk' : pick(night ? ['sleep', 'sleep', 'sit'] : ['walk', 'walk', 'sit', 'groom', 'sleep']), rnd(5, 14));
        }
    }
    this.draw(dt);
  }
}

/** Sóc: kiếm ăn quanh gốc cây; thấy Kael (< 4.5 m) thì nhảy tới thân cây và leo lên, đợi Kael đi xa mới xuống. */
class Squirrel extends Critter {
  constructor(zoo, tree) {
    const a = Math.random() * Math.PI * 2;
    super(zoo, 'squirrel', 'hd2d/animals/squirrel.png', 9, 0.017, tree.x + Math.cos(a) * 1.6, tree.z + Math.sin(a) * 1.6 + 0.6);
    this.tree = tree;
    // leo ở mặt thân cây quay về camera
    this.trunk = new THREE.Vector2(tree.x, tree.z + 0.22);
    this.home.set(tree.x, tree.z + 1.2);
    this.climbH = 0;
    this.set('sit', rnd(1, 3));
  }
  update(dt) {
    this.t -= dt;
    const dk = this.distKael();
    const base = this.zoo.ground(this.trunk.x, this.trunk.y, this.pos.y + 1) ?? this.pos.y;
    if (dk < 4.5 && ['sit', 'hop', 'look'].includes(this.state)) { this.target = this.trunk.clone(); this.set('totree', 3); }
    switch (this.state) {
      case 'totree':
        this.play('hop');
        if (this.moveTo(dt, 3.6, 0.12) || this.t < 0) { this.pos.x = this.trunk.x; this.pos.z = this.trunk.y; this.set('up', 0); this.topH = rnd(1.1, 1.7); }
        break;
      case 'up':
        this.play('climb');
        this.climbH = Math.min(this.topH, this.climbH + dt * 2.2);
        this.pos.y = base + this.climbH;
        if (this.climbH >= this.topH) this.set('cling', 4);
        break;
      case 'cling':
        this.play('cling');
        this.pos.y = base + this.climbH;
        if (dk < 7) this.t = Math.max(this.t, 3);
        if (this.t < 0) this.set('down', 0);
        break;
      case 'down':
        this.play('climb');
        this.climbH = Math.max(0, this.climbH - dt * 1.6);
        this.pos.y = base + this.climbH;
        if (dk < 4.5) this.set('up', 0);
        else if (this.climbH <= 0) { this.set('look', 1.5); }
        break;
      case 'hop':
        if (!this.target) this.target = this.wanderTarget(2.4);
        this.play('hop');
        if (this.moveTo(dt, 1.8) || this.t < 0) this.set(pick(['sit', 'sit', 'look', 'hop']), rnd(1.5, 4));
        break;
      default:
        this.play(this.state);
        if (this.t < 0) { this.target = null; this.set(pick(['hop', 'sit', 'look']), rnd(1.5, 4)); }
    }
    // khi leo thì đầu hướng lên: sprite xoay sẵn trong sheet; nhích ra trước thân cây cho khỏi bị che
    this.spr.mesh.position.z = this.climbH > 0 ? 0.08 : 0;
    this.draw(dt);
  }
}

/** Đàn chim sẻ trên đường: mổ thóc, nhảy lò cò; người tới gần thì cả đàn bay tán loạn, lát sau bay về. */
class Flock {
  constructor(zoo, x, z, n = 5) {
    this.zoo = zoo;
    this.c = new THREE.Vector2(x, z);
    this.birds = [];
    for (let i = 0; i < n; i++) {
      const b = new Critter(zoo, 'bird', 'hd2d/notice/sparrow.png', 7, 0.011, x + rnd(-0.9, 0.9), z + rnd(-0.6, 0.6));
      b.spr.mesh.position.y = 0.11;
      b.spot = new THREE.Vector3().copy(b.pos);
      b.vel = new THREE.Vector3();
      b.set('peck', rnd(0.5, 3));
      b.delay = 0;
      b.spr.setFlip(Math.random() < 0.5);
      this.birds.push(b);
    }
    this.away = 0;
    this.gone = false;
  }
  near(r) {
    const k = this.zoo.kael;
    if (Math.hypot(k.x - this.c.x, k.z - this.c.y) < r) return true;
    for (const p of this.zoo.people) if (Math.hypot(p.x - this.c.x, p.z - this.c.y) < r * 0.6) return true;
    return false;
  }
  update(dt) {
    const night = this.zoo.night;
    if (!this.gone && (this.near(2.6) || night)) {
      this.gone = true;
      this.away = 0;
      const k = this.zoo.kael;
      for (const b of this.birds) {
        const ax = b.pos.x - k.x, az = b.pos.z - k.z, l = Math.hypot(ax, az) || 1;
        b.vel.set((ax / l) * rnd(2.5, 4) + rnd(-1, 1), rnd(2.6, 3.6), (az / l) * rnd(1.5, 3) + rnd(-1, 1));
        b.delay = rnd(0, 0.25);
        b.set('fly', 0);
        b.spr.setFlip(b.vel.x < 0);
      }
    }
    if (this.gone) {
      this.away += dt;
      // về lại khi đã yên ít nhất 14 s và không ai ở gần
      if (!night && this.away > 14 && !this.near(6)) {
        this.gone = false;
        for (const b of this.birds) {
          b.pos.set(b.spot.x + rnd(-4, 4), b.spot.y + rnd(5, 7), b.spot.z + rnd(-3, 1));
          b.set('land', 0);
          b.spr.setFlip(b.spot.x < b.pos.x);
        }
      }
    }
    for (const b of this.birds) {
      b.t -= dt;
      if (b.state === 'fly') {
        b.delay -= dt;
        if (b.delay > 0) { b.play('peck'); b.draw(dt); continue; }
        b.vel.y += dt * 0.6;
        b.pos.addScaledVector(b.vel, dt);
        b.play('fly');
        b.spr.root.visible = b.pos.y - b.spot.y < 14;
      } else if (b.state === 'land') {
        b.spr.root.visible = true;
        const d = new THREE.Vector3().subVectors(b.spot, b.pos);
        const L = d.length();
        if (L < 0.06) { b.pos.copy(b.spot); b.set('peck', rnd(0.5, 2)); }
        else { b.pos.addScaledVector(d, Math.min(1, (dt * 3.2) / L)); b.play(L < 1.2 ? 'fly' : 'glide'); }
      } else {
        b.spr.root.visible = true;
        // mổ, đứng ngó, nhảy lò cò vài bước
        if (b.state === 'hop') {
          b.hopT = (b.hopT || 0) + dt;
          const s = Math.min(1, b.hopT / 0.25);
          b.pos.lerpVectors(b.from, b.to, s);
          b.pos.y += Math.sin(s * Math.PI) * 0.08;
          b.play('idle');
          if (s >= 1) { b.spot.copy(b.to); b.set('peck', rnd(0.6, 2.5)); }
        } else {
          b.play(b.state === 'peck' ? 'peck' : 'idle');
          if (b.t < 0) {
            if (Math.random() < 0.45) {
              const nx = THREE.MathUtils.clamp(b.pos.x + rnd(-0.5, 0.5), this.c.x - 1.4, this.c.x + 1.4);
              const nz = THREE.MathUtils.clamp(b.pos.z + rnd(-0.4, 0.4), this.c.y - 1, this.c.y + 1);
              const h = this.zoo.ground(nx, nz, b.pos.y);
              if (h !== null && Math.abs(h - b.pos.y) < 0.2) {
                b.from = b.pos.clone(); b.to = new THREE.Vector3(nx, h, nz); b.hopT = 0;
                b.spr.setFlip(nx < b.pos.x);
                b.set('hop', 1);
              } else b.set('peck', rnd(0.5, 2));
            } else b.set(Math.random() < 0.6 ? 'peck' : 'look', rnd(0.6, 2.5));
          }
        }
      }
      b.draw(dt);
    }
  }
  get pos() { return { x: this.c.x, z: this.c.y }; }
}

// chỗ ở cố định (toạ độ thế giới)
const VILLAGE_DOGS = [[-3.2, 4.6], [7.5, 9.5], [-9, 15]];
const VILLAGE_CATS = [[4.6, -3.6, 'grey'], [-6.5, 9.8, 'orange'], [10.5, 2.5, 'orange'], [-2, -6.2, 'grey']];
const VILLAGE_FLOCKS = [[1.6, 8.4], [-4.8, 1.6], [0.5, 15.5], [6.2, 4.2], [-8.5, 7.5]];

export class Zoo {
  /**
   * @param physics Physics (groundAt) ; @param trees danh sách {x, z} gốc cây; @param zoneOffsets bake zone_offsets
   */
  constructor(scene, physics, trees, zoneOffsets) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.physics = physics;
    this.kael = new THREE.Vector3();
    this.people = [];
    this.night = false;
    this.all = [];
    for (const [x, z] of VILLAGE_DOGS) this.all.push(new Dog(this, x, z));
    for (const [x, z, c] of VILLAGE_CATS) this.all.push(new Cat(this, x, z, c));
    for (const [x, z] of VILLAGE_FLOCKS) this.all.push(new Flock(this, x, z, 4 + Math.floor(Math.random() * 3)));
    // rừng: chim trên đường mòn, sóc ở các gốc cây (mỗi cây thứ 6 một con)
    const wo = zoneOffsets?.woods || [-79.8, 0, -4];
    for (const [x, z] of [[18, 2], [-6, -8], [-24, 6], [6, 14], [30, -12], [-36, -10]]) this.all.push(new Flock(this, wo[0] + x, wo[2] + z, 4));
    trees.forEach((t, i) => { if (i % 6 === 0) this.all.push(new Squirrel(this, t)); });
  }

  ground(x, z, y) {
    const ph = this.physics, cy = ph.curY;
    const h = ph.groundAt(x, z, y, 0.6);
    ph.curY = cy;
    return h;
  }

  update(dt, kaelPos, minutes) {
    this.kael.copy(kaelPos);
    const hr = (minutes / 60) % 24;
    this.night = hr >= 21 || hr < 5.5;
    for (const a of this.all) {
      const p = a.pos;
      const far = Math.hypot(p.x - kaelPos.x, p.z - kaelPos.z) > 40;
      const root = a.spr ? [a.spr.root] : a.birds.map((b) => b.spr.root);
      if (far) { for (const r of root) r.visible = false; continue; }
      if (a.spr) a.spr.root.visible = !(a instanceof Squirrel && this.night);
      if (a instanceof Squirrel && this.night) continue;
      a.update(dt);
    }
  }
}
