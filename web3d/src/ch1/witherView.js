// Rừng Dawnlight khô héo dần sau khi Đá Tâm Dương bị lấy (_apply_wither / _update_leaf_fall của ch1_side_quests.gd):
// ngày 1-3 cây cỏ ngả vàng, ngày 4 thông vàng hẳn, ngày 5 lá rụng thưa, từ ngày 6 chỉ còn cành trơ.
import * as THREE from 'three';
import { preload, tex } from '../materials.js';

const SKIP = /chest|corpse|ruin|sign|sun_herb|bridge|rock|stone|relic/;
const GRASS = /octo\/(grass|foot|lip|fringe)/;
const DRY = { pine: [1, 0.86, 0.5], grass: [0.82, 0.62, 0.34] };
const SUFFIX = ['', '', '', '', '_gold', '_sparse', '_bare'];
const mix = (c, k) => c.map((v) => 1 + (v - 1) * k);

export class WitherView {
  constructor(world, host) { this.world = world; this.host = host; this.day = 0; this.leaves = null; this.falling = 0; }

  async apply(day) {
    this.day = day;
    const level = Math.min(1, day / 4), suffix = SUFFIX[Math.min(day, 6)];
    if (suffix) await preload([0, 1, 2, 3].map((i) => `hd2d/octo/pine_${i}${suffix}.png`)).catch(() => {});
    if (this.day !== day) return;
    const mats = this.mats ??= new Map();
    this.world.zones.woods.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.userData.node, path = n?.t === 'sprite' ? n.tex : null;
      if (typeof path === 'string') {
        if (SKIP.test(path)) return;
        const pine = path.includes('/pine_'), k = pine ? (day <= 3 ? mix(DRY.pine, day / 4) : [1, 1, 1]) : mix(DRY.grass, level), m = o.material;
        const w = m.userData.wither ??= { base: m.userData.mod ? m.userData.mod.value.toArray() : m.color.toArray(), tex: m.userData.map?.value ?? m.map };
        const c = w.base.map((v, i) => v * k[i]);
        if (m.userData.mod) m.userData.mod.value.set(...c); else m.color.setRGB(...c);
        if (pine) { const t = suffix ? tex(path.replace('.png', suffix + '.png')) : w.tex; if (m.userData.map) m.userData.map.value = t; else m.map = t; }
        if (path.includes('flower')) o.visible = level < 0.5;
        return;
      }
      // cỏ mặt đất dùng chung vật liệu với vùng khác: nhuộm trên bản sao riêng của rừng
      const src = o.userData.src ?? o.material, i = this.world.mats.indexOf(src);
      if (i < 0 || !src.color || !(o.name === 'ground' || GRASS.test(String(this.world.d.materials[i].tex)))) return;
      o.userData.src = src;
      if (!mats.has(src)) { const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; mats.set(src, m); }
      const m = mats.get(src), k = mix(DRY.grass, level);
      m.color.setRGB(src.color.r * k[0], src.color.g * k[1], src.color.b * k[2]);
      o.material = m;
    });
  }

  leafFall(day) { this.falling = this.host._cur_zone === 'woods' && (day === 4 || day === 5) ? (day === 5 ? 70 : 35) : 0; }

  update(dt, pos) {
    if (!this.leaves) {
      if (!this.falling) return;
      const geo = new THREE.PlaneGeometry(0.11, 0.08), mat = new THREE.MeshLambertMaterial({ color: 0xd9a03a, side: THREE.DoubleSide });
      this.leaves = new THREE.InstancedMesh(geo, mat, 70);
      this.leaves.frustumCulled = false;
      this.p = Array.from({ length: 70 }, () => ({ x: 0, y: -1, z: 0, r: Math.random() * 6, s: 0.5 + Math.random() * 0.5, on: false }));
      this.world.group.add(this.leaves);
      this.o = new THREE.Object3D();
    }
    this.p.forEach((l, i) => {
      if (!l.on || l.y < pos.y) {
        const first = !l.on;
        l.on = i < this.falling;
        if (l.on) { l.x = pos.x + (Math.random() - 0.5) * 18; l.z = pos.z + 1 + (Math.random() - 0.5) * 14; l.y = pos.y + (first ? Math.random() * 5 : 5 + Math.random()); }
      }
      l.y -= dt * l.s; l.r += dt * 1.6; l.x += Math.sin(l.r) * dt * 0.4;
      this.o.position.set(l.x, l.y, l.z); this.o.rotation.set(l.r, l.r * 0.7, l.r * 1.3); this.o.scale.setScalar(l.on ? 1 : 0); this.o.updateMatrix();
      this.leaves.setMatrixAt(i, this.o.matrix);
    });
    this.leaves.instanceMatrix.needsUpdate = true;
  }
}
