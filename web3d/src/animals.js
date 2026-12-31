// Thú nhỏ sống trong thế giới mở: chó, mèo trong làng; chim sẻ trên đường (bay đi khi có người tới);
// sóc quanh gốc cây trong rừng (thấy người thì chạy tới thân cây, leo lên rồi khuất vào tán lá).
// Ngoài đồng (Wildlife): chim, quạ, sóc, thỏ, nai, vịt trời, bướm mọc ra quanh chỗ Kael đi tới và dọn đi khi đã xa.
// Sprite 2D pixel: assets/hd2d/animals/*.png, 3 hướng nhìn (chó chỉ có góc ngang), và bảng khung hình animalSheets.json (tools/gen_animals.py).
import * as THREE from 'three';
import { SheetSprite } from './engine/sprite.js';
import { tex } from './materials.js';
import SHEETS from './animalSheets.json';
import { LAIRS, placeAt } from './map/realm.js';
import { within } from './map/towns.js';

const DOGS = ['tan', 'collie', 'grey'];
export const ANIMAL_SHEETS = [
  ...DOGS.map((c) => `hd2d/animals/dog_${c}.png`), 'hd2d/animals/cat_grey.png', 'hd2d/animals/cat_orange.png',
  'hd2d/animals/squirrel.png', 'hd2d/animals/sparrow.png', ...['rabbit', 'deer', 'stag', 'duck', 'butterfly'].map((n) => `hd2d/animals/${n}.png`),
];
const PX = { dog: 0.019, cat: 0.0155, squirrel: 0.03, sparrow: 0.028, rabbit: 0.026, deer: 0.025, duck: 0.03, butterfly: 0.02 }; // dân làng là 0.035
// hàng của sheet theo góc nhìn: S (mặt về người chơi), E, N; hướng tây lật ngang
const DIR_E = 1;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

class Critter {
  constructor(zoo, kind, sheet, x, z) {
    this.zoo = zoo;
    this.kind = kind;
    const { cols, rows, anims } = SHEETS[kind], px = PX[kind];
    this.anims = anims;
    this.rows = rows;
    this.spr = new SheetSprite(sheet, { hf: cols, vf: rows, px, shaded: true, shadow: true });
    this.spr.mesh.position.set(0, this.spr.ch * 0.5 * px, 0);
    this.dir = DIR_E;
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

  /** Quay theo véc-tơ (x sang phải, z về phía người xem); sheet 8 hướng thì chọn đúng hàng, không lật. */
  face(x, z) {
    if (Math.hypot(x, z) < 1e-3) return;
    if (this.rows === 8) {
      // thứ tự hàng trùng anim8 / crowd.js: 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
      this.dir = [0, 7, 6, 5, 4, 3, 2, 1][((Math.round(Math.atan2(x, z) / (Math.PI / 4)) % 8) + 8) % 8];
      this.spr.setFlip(false);
      return;
    }
    const a = Math.atan2(z, Math.abs(x)), lim = this.dir === DIR_E ? 1.0 : 0.75; // góc lệch khỏi phương ngang
    this.dir = a > lim ? 0 : a < -lim ? 2 : DIR_E;
    if (Math.abs(x) > 0.02 * Math.hypot(x, z)) this.spr.setFlip(x < 0);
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
    if (h === null || Math.abs(h - this.pos.y) > 0.45 || (this.shy && this.zoo.wet(nx, nz) !== null)) { this.target = null; return true; }
    this.pos.set(nx, h, nz);
    this.face(dx, dz);
    return false;
  }

  wanderTarget(r) {
    const a = Math.random() * Math.PI * 2, d = rnd(r * 0.3, r);
    return new THREE.Vector2(this.home.x + Math.cos(a) * d, this.home.y + Math.sin(a) * d);
  }

  distKael() { const k = this.zoo.kael; return Math.hypot(k.x - this.pos.x, k.z - this.pos.z); }
  faceKael() { this.face(this.zoo.kael.x - this.pos.x, this.zoo.kael.z - this.pos.z); }

  draw(dt) {
    const [col, n, fps] = this.anims[this.anim] || Object.values(this.anims)[0];
    this.at += dt * fps;
    this.spr.frame(col + (Math.floor(this.at) % n), Math.min(this.dir, this.rows - 1));
    this.spr.root.position.copy(this.pos);
  }
}

/** Chó: lang thang quanh nhà, đánh hơi, ngồi vẫy đuôi; thấy Kael thì chạy lại ngồi vẫy đuôi, thỉnh thoảng sủa; đêm nằm ngủ. */
class Dog extends Critter {
  constructor(zoo, x, z, coat) { super(zoo, 'dog', `hd2d/animals/dog_${coat}.png`, x, z); this.set('idle', rnd(1, 3)); }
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
  constructor(zoo, x, z, color) { super(zoo, 'cat', `hd2d/animals/cat_${color}.png`, x, z); this.set('sit', rnd(2, 5)); }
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
/** Tán lá bắt đầu ở đâu trên thân: phần chiều cao tính từ gốc, theo từng loại cây. */
const LEAF = [[/pine_\d/, 0.13], [/birch/, 0.33], [/fruit/, 0.44], [/willow/, 0.36], [/cherry/, 0.38], [/tree_pine/, 0.22]];
class Squirrel extends Critter {
  constructor(zoo, tree) {
    const a = Math.random() * Math.PI * 2;
    super(zoo, 'squirrel', 'hd2d/animals/squirrel.png', tree.x + Math.cos(a) * 1.6, tree.z + Math.sin(a) * 1.6 + 0.6);
    this.home.set(tree.x, tree.z + 1.2);
    this.climbH = 0; this.leaf = 1;
    this.high = this.spr.ch * this.spr.px;
    this.set('sit', rnd(1, 3));
  }
  /** Cây đang thật sự đứng gần đây nhất (cây có thể đã bị xoá, dời bằng F2). Leo ở mặt thân quay về camera. */
  spot() {
    const t = this.zoo.tree(this.pos.x, this.pos.z, 7);
    if (!t) return false;
    this.trunk = new THREE.Vector2(t.x, t.z + 0.22); this.leaf = t.leaf;
    return true;
  }
  update(dt) {
    this.t -= dt;
    const dk = this.distKael();
    if (dk < 4.5 && ['sit', 'hop', 'look'].includes(this.state) && this.spot()) { this.target = this.trunk.clone(); this.set('totree', 3); }
    const base = this.trunk ? this.zoo.ground(this.trunk.x, this.trunk.y, this.pos.y - this.climbH + 1) ?? this.pos.y - this.climbH : 0;
    switch (this.state) {
      case 'totree':
        this.play('hop');
        if (this.moveTo(dt, 3.6, 0.12) || this.t < 0) {
          if (Math.hypot(this.pos.x - this.trunk.x, this.pos.z - this.trunk.y) > 0.6) { this.target = null; this.set('hop', 1.5); break; }      // vướng bậc đất, không tới được gốc
          this.pos.x = this.trunk.x; this.pos.z = this.trunk.y; this.set('up', 0);
        }
        break;
      case 'up':
        this.play('climb');
        this.climbH = Math.min(this.leaf, this.climbH + dt * 2.2);
        this.pos.y = base + this.climbH;
        if (this.climbH >= this.leaf) this.set('hide', rnd(8, 14));
        break;
      case 'hide': // trong tán lá: Kael còn quanh đây thì chưa xuống
        if (dk < 9) this.t = Math.max(this.t, 5);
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
    // phần thân đã chui vào tán lá thì cắt khỏi hình
    const { spr, high } = this, see = this.climbH > 0 ? THREE.MathUtils.clamp((this.leaf - this.climbH) / high, 0, 1) : 1;
    spr.mesh.visible = see > 0.04;
    if (!spr.mesh.visible) return;
    spr.tex.repeat.y = see / spr.vf; spr.mesh.scale.y = high * see; spr.mesh.position.y = high * see * 0.5;
  }
}

/** Đàn chim sẻ trên đường: mổ thóc, nhảy lò cò; người tới gần thì cả đàn bay tán loạn, lát sau bay về. */
class Flock {
  /** kind: loài (bảng animalSheets), tint: nhuộm màu lông, big: to hơn chim sẻ bao nhiêu, shy: người tới gần chừng này thì bay. */
  constructor(zoo, x, z, n = 5, { kind = 'sparrow', tint = null, big = 1, shy = 2.6, wide = 1 } = {}) {
    this.shy = shy;
    this.zoo = zoo;
    this.c = new THREE.Vector2(x, z);
    this.birds = [];
    for (let i = 0; i < n; i++) {
      const b = new Critter(zoo, kind, `hd2d/animals/${kind}.png`, x + rnd(-0.9, 0.9) * wide, z + rnd(-0.6, 0.6) * wide);
      b.spr.root.scale.setScalar(big);
      if (tint) b.spr.modulate.setRGB(...tint);
      if (kind === 'duck') b.pos.y = zoo.wet(b.pos.x, b.pos.z) ?? b.pos.y;
      b.spot = new THREE.Vector3().copy(b.pos);
      b.vel = new THREE.Vector3();
      b.set('peck', rnd(0.5, 3));
      b.delay = 0;
      b.face(rnd(-1, 1), rnd(-1, 1));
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
    if (!this.gone && (this.near(this.shy) || night)) {
      this.gone = true;
      this.away = 0;
      const k = this.zoo.kael;
      for (const b of this.birds) {
        const ax = b.pos.x - k.x, az = b.pos.z - k.z, l = Math.hypot(ax, az) || 1;
        b.vel.set((ax / l) * rnd(2.5, 4) + rnd(-1, 1), rnd(2.6, 3.6), (az / l) * rnd(1.5, 3) + rnd(-1, 1));
        b.delay = rnd(0, 0.25);
        b.set('fly', 0);
        b.face(b.vel.x, b.vel.z);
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
          b.face(b.spot.x - b.pos.x, b.spot.z - b.pos.z);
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
                b.face(nx - b.pos.x, nz - b.pos.z);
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

/** Thỏ, nai: gặm cỏ, đi quanh; người tới gần thì chạy vụt đi rồi mất hút. */
class Runner extends Critter {
  constructor(zoo, x, z, kind, sheet = kind) { super(zoo, kind, `hd2d/animals/${sheet}.png`, x, z); this.shy = true; this.rabbit = kind === 'rabbit'; this.set('rest', rnd(1, 4)); }
  update(dt) {
    this.t -= dt;
    const dk = this.distKael(), k = this.zoo.kael, { rabbit } = this;
    if (dk < (rabbit ? 5.5 : 10.5) && this.state !== 'flee') { this.set('flee', 9); this.target = null; }
    if (this.state === 'flee') {
      if (!this.target) { const a = Math.atan2(this.pos.z - k.z, this.pos.x - k.x) + rnd(-0.7, 0.7) + (this.stuck ? rnd(-1.6, 1.6) : 0), d = rabbit ? rnd(3, 6) : 14; this.target = new THREE.Vector2(this.pos.x + Math.cos(a) * d, this.pos.z + Math.sin(a) * d); }
      this.play(rabbit ? 'hop' : 'run');
      const x = this.pos.x, z = this.pos.z;
      if (this.moveTo(dt, rabbit ? 6.4 : 8.6, 0.3)) this.target = null;
      this.stuck = Math.hypot(this.pos.x - x, this.pos.z - z) < 0.01;
      if (dk > 30 || this.t < 0) this.gone = dk > 26;
      if (this.t < 0) this.set('rest', 2);
    } else if (this.state === 'walk') {
      this.target ??= this.wanderTarget(rabbit ? 2.5 : 5);
      this.play(rabbit ? 'hop' : 'walk');
      if (this.moveTo(dt, rabbit ? 2 : 1.1) || this.t < 0) { this.target = null; this.set('rest', rnd(1.5, 5)); }
    } else {
      this.play(rabbit ? 'sit' : this.up ? 'stand' : 'graze');
      if (this.t < 0) { this.up = !this.up; this.set(Math.random() < 0.45 ? 'walk' : 'rest', rnd(2, 5)); }
    }
    this.draw(dt);
  }
}
/** Bướm bay chập chờn trên hoa cỏ. */
class Butterfly extends Critter {
  constructor(zoo, x, z) { super(zoo, 'butterfly', 'hd2d/animals/butterfly.png', x, z); this.spr.mesh.castShadow = false; this.spr.modulate.setRGB(...pick([[1.1, 0.95, 0.5], [0.65, 0.8, 1.3], [1.3, 0.7, 0.55], [1.2, 1.2, 1.2]])); this.age = rnd(0, 9); this.base = this.pos.y; }
  update(dt) { this.age += dt; const a = this.age; this.pos.set(this.home.x + Math.sin(a * 0.7) * 2.2 + Math.sin(a * 2.3) * 0.4, this.base + 0.8 + Math.sin(a * 3.1) * 0.25, this.home.y + Math.cos(a * 0.53) * 1.6); this.play('flap'); this.face(Math.cos(a * 0.7), 0); this.draw(dt); }
}

/** Thú hoang ngoài đồng: quanh Kael luôn có vài con, chọn theo chỗ (hồ có vịt, rừng có sóc, đồng cỏ có thỏ và nai, phế tích có quạ). */
class Wildlife {
  constructor(zoo) { this.zoo = zoo; this.list = []; this.t = 0; }
  drop(e) { for (const c of e.a.birds ?? [e.a]) { this.zoo.group.remove(c.spr.root); } }
  clear() { for (const e of this.list) this.drop(e); this.list = []; }
  update(dt, map) {
    const { zoo } = this, k = zoo.kael;
    this.list = this.list.filter((e) => { const p = e.a.pos; if (!e.a.gone || e.a instanceof Flock) if (Math.hypot(p.x - k.x, p.z - k.z) < 58) { if (e.a instanceof Squirrel && zoo.night) { e.a.spr.root.visible = false; return true; } if (e.a.spr) e.a.spr.root.visible = true; e.a.update(dt); return true; } this.drop(e); return false; });
    if ((this.t -= dt) > 0 || this.list.length >= 11 || !(k.x > 60 || k.z < -110)) return;
    this.t = 0.35;
    // phía trước mặt, ngoài tầm nhìn gần
    const a = Math.random() * 6.283, d = rnd(this.list.length < 4 ? 14 : 24, 38), x = k.x + Math.cos(a) * d, z = k.z + Math.sin(a) * d, s = map.terrain.sample(x, z), n = (f) => this.list.filter((e) => e.k === f).length;
    if (map.towns.some((t) => within(t, x, z, 12)) || s?.hill || map.terrain.peaks.height(x, z) > 0.2) return;
    const add = (kind, c) => this.list.push({ k: kind, a: c });
    if (s?.wet) { if (n('vịt') < 2 && s.lev - s.y > 0.3 && [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([u, v]) => map.terrain.sample(x + u, z + v)?.wet)) add('vịt', new Flock(zoo, x, z, 3 + Math.floor(Math.random() * 3), { kind: 'duck', shy: 7, wide: 2 })); return; }
    const r = Math.random(), place = placeAt({ x, z }), ruin = place && LAIRS.some((l) => l.name === place);
    if (ruin) { if (n('quạ') < 2) add('quạ', new Flock(zoo, x, z, 3 + Math.floor(Math.random() * 3), { tint: [0.17, 0.16, 0.2], big: 1.7, shy: 5, wide: 1.8 })); return; }
    if (r < 0.3 && !zoo.night) { const t = this.tree(map, x, z); if (t && n('sóc') < 4) { add('sóc', new Squirrel(zoo, t)); return; } }
    if (r < 0.55) { if (n('chim') < 3 && !zoo.night) add('chim', new Flock(zoo, x, z, 4 + Math.floor(Math.random() * 4), { shy: 3.4 })); } else if (r < 0.75) { if (n('thỏ') < 3) add('thỏ', new Runner(zoo, x, z, 'rabbit')); } else if (r < 0.86) { if (!n('nai') && !place && !map.host._is_night) { add('nai', new Runner(zoo, x, z, 'deer', 'stag')); for (let i = 0; i < 2; i++) add('nai', new Runner(zoo, x + rnd(-3, 3), z + rnd(-3, 3), 'deer')); } } else if (!zoo.night && n('bướm') < 3) add('bướm', new Butterfly(zoo, x, z));
  }
  /** Cây to gần (x, z) nhất trong 7 m. */
  tree(map, x, z) { let b = null, m = 7; for (const e of map.prefabs.wild.values()) if (!e.off && /pine|oak|birch/.test(e.sprite.tex)) { const d = Math.hypot(e.at.x - x, e.at.z - z); if (d < m) { m = d; b = e.at; } } return b && { x: b.x, z: b.z }; }
}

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
    this.out = new Wildlife(this);
    VILLAGE_DOGS.forEach(([x, z], i) => this.all.push(new Dog(this, x, z, DOGS[i % DOGS.length])));
    for (const [x, z, c] of VILLAGE_CATS) this.all.push(new Cat(this, x, z, c));
    for (const [x, z] of VILLAGE_FLOCKS) this.all.push(new Flock(this, x, z, 4 + Math.floor(Math.random() * 3)));
    // rừng: chim trên đường mòn, sóc ở các gốc cây (mỗi cây thứ 6 một con)
    const wo = zoneOffsets?.woods || [-79.8, 0, -4];
    for (const [x, z] of [[18, 2], [-6, -8], [-24, 6], [6, 14], [30, -12], [-36, -10]]) this.all.push(new Flock(this, wo[0] + x, wo[2] + z, 4));
    trees.forEach((t, i) => { if (i % 6 === 0) this.all.push(new Squirrel(this, t)); });
  }

  /** Cây to đang đứng gần (x, z) nhất trong r mét, kèm độ cao tán lá bắt đầu (m). */
  tree(x, z, r) {
    const P = this.physics.map?.prefabs;
    let b = null, m = r;
    for (const l of P ? [P.ents, P.wild] : []) for (const e of l.values()) {
      if (!e.sprite || !/pine|oak|birch|tree_(fruit|willow)|cherry/.test(e.sprite.tex) || e.off || (e.parts?.length && P.gone(e))) continue;
      const d = Math.hypot(e.at.x - x, e.at.z - z);
      if (d < m) { m = d; b = e; }
    }
    if (!b) return null;
    const h = b.box?.isEmpty?.() === false ? b.box.max.y - b.box.min.y : tex(b.sprite.tex).image.height * b.sprite.px;
    return { x: b.at.x, z: b.at.z, leaf: Math.max(0.55, h * (LEAF.find(([q]) => q.test(b.sprite.tex))?.[1] ?? 0.36)) };
  }
  /** Mặt nước ở (x, z), hoặc null nếu là đất. */
  wet(x, z) { const s = this.physics.map?.terrain.sample(x, z); return s?.wet ? s.lev : null; }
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
    if (this.physics.map) this.out.update(dt, this.physics.map);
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
