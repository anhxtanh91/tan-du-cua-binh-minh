// Kael: sprite sheet anim8 (ô 64 px, 12 cột, hàng 0-7 đứng yên, 8-15 đi; hướng S,SW,W,NW,N,NE,E,SE; chân ở (32,60)).
// Đi 3.6 m/s, giữ Shift chạy 5.6 m/s (như peacehaven_3d.gd).
import * as THREE from 'three';
import { tex } from './materials.js';
import { pad } from './engine/gamepad.js';

const PX = 0.035;
const WALK = 3.6, RUN = 5.6;
const RADIUS = 0.24;
export const SPRITE_DEPTH_PULL = 0.45;

export class Player {
  constructor(scene, world, x, z, keys = null) {
    this.world = world;
    this.pos = new THREE.Vector3(x, 0, z);
    this.dir = 0;
    this.moving = false;
    this.animT = 0;
    this.keys = keys || new Set();
    const own = !keys;
    const t = tex('anim8/kael.png').clone();
    t.needsUpdate = true;
    t.repeat.set(1 / 12, 1 / 16);
    this.tex = t;
    const geo = new THREE.PlaneGeometry(64, 64).translate(0, 27, 0); // như offset (0, 27) của Sprite3D bản Godot: chân (hàng 60) ở gốc
    const mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.scale.setScalar(PX);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking });
    this.mesh.renderOrder = 3;
    scene.add(this.mesh);
    // bóng tròn mềm dưới chân (sprite đứng nên bóng mặt trời mỏng)
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(0,0,0,0.45)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2;
    scene.add(this.blob);
    if (own) {
      addEventListener('keydown', (e) => { this.keys.add(e.code); });
      addEventListener('keyup', (e) => { this.keys.delete(e.code); });
      addEventListener('blur', () => this.keys.clear());
    }
    this.setFrame(0, 0);
  }

  setFrame(col, row) {
    this.tex.offset.set(col / 12, 1 - (row + 1) / 16);
  }

  free(x, z) {
    const w = this.world;
    if (w.blocked({ x, y: z })) return false;
    for (let a = 0; a < 6; a++) {
      const t = (a / 6) * Math.PI * 2;
      if (w.blocked({ x: x + Math.cos(t) * RADIUS, y: z + Math.sin(t) * RADIUS })) return false;
    }
    return true;
  }

  update(dt, camera) {
    const k = this.keys;
    let ix = 0, iz = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
    if (pad.move.x || pad.move.z) { ix = pad.move.x; iz = pad.move.z; }
    const run = k.has('ShiftLeft') || k.has('ShiftRight');
    this.moving = ix !== 0 || iz !== 0;
    if (this.moving) {
      const l = Math.hypot(ix, iz);
      ix /= l; iz /= l;
      this.dir = dir8(ix, iz);
      const spd = (run ? RUN : WALK) * dt;
      // trượt theo vách: thử cả bước, rồi từng trục
      const nx = this.pos.x + ix * spd, nz = this.pos.z + iz * spd;
      if (this.free(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
      else if (ix && this.free(nx, this.pos.z)) this.pos.x = nx;
      else if (iz && this.free(this.pos.x, nz)) this.pos.z = nz;
    }
    const gy = this.world.height({ x: this.pos.x, y: this.pos.z });
    this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 18);
    this.animT += dt * (this.moving ? (run ? 19 : 13) : 7);
    this.setFrame(Math.floor(this.animT) % 12, this.moving ? this.dir + 8 : this.dir);
    // sprite kéo về phía camera một chút để không bị ván cầu / mép cỏ phía trước chân che mất
    const toCam = new THREE.Vector3().subVectors(camera.position, this.pos).normalize().multiplyScalar(SPRITE_DEPTH_PULL);
    this.mesh.position.copy(this.pos).add(toCam);
    this.blob.position.set(this.pos.x, this.pos.y + 0.03, this.pos.z + 0.05);
  }
}

/** Hướng 8 phía theo thứ tự S,SW,W,NW,N,NE,E,SE. */
function dir8(x, z) {
  const a = Math.atan2(x, z); // 0 = S (+z)
  const i = Math.round(a / (Math.PI / 4));
  return [0, 7, 6, 5, 4, 3, 2, 1][((i % 8) + 8) % 8];
}
