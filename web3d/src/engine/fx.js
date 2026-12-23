// Hiệu ứng chiến đấu HD-2D (chuyển từ prologue_3d.gd): vệt chém ánh sáng, lóe starburst, tia lửa, tàn lửa,
// vòng xung kích, bóng mờ khi lướt, mũi tên ánh sáng. Đèn điểm dùng một bể cố định để three.js khỏi biên dịch lại shader.
import * as THREE from 'three';
import { tex } from '../materials.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor(scene, camera, nLights = 5) {
    this.scene = scene;
    this.camera = camera;
    this.items = [];
    this.lights = [];
    for (let i = 0; i < nLights; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 6, 1.6);
      l.userData.busy = 0;
      scene.add(l);
      this.lights.push(l);
    }
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.quad = new THREE.PlaneGeometry(1, 1);
    this.torus = new THREE.TorusGeometry(0.91, 0.09, 6, 40).rotateX(Math.PI / 2);
  }

  light(pos, color, energy, range, dur) {
    let l = this.lights.find((x) => x.userData.busy <= 0) || this.lights.reduce((a, b) => (a.userData.busy < b.userData.busy ? a : b));
    l.position.copy(pos);
    l.color.copy(color);
    l.distance = range;
    l.userData = { busy: dur, dur, e: energy * Math.PI };
    l.intensity = energy * Math.PI;
    return l;
  }

  addMat(texPath, tint, additive = true, billboard = false) {
    const m = new THREE.MeshBasicMaterial({
      map: texPath ? tex(texPath) : null, color: new THREE.Color(tint[0], tint[1], tint[2]), transparent: true, opacity: tint[3] ?? 1,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    m.userData.tint = tint;
    m.userData.billboard = billboard;
    return m;
  }

  /** Vệt chém: quad cộng màu xoay quét một cung, nghiêng theo combo. dir = hướng 2D trên mặt đất. */
  slash(pos, dir, texPath, tint, size, tiltX, tiltZ, lightCol) {
    const d = dir.lengthSq ? dir.clone().normalize() : new THREE.Vector2(1, 0);
    const pivot = new THREE.Group();
    pivot.position.set(pos.x + d.x * 0.45, pos.y + 0.92, pos.z + d.y * 0.45);
    pivot.rotation.y = Math.atan2(-d.y, d.x);
    const tilt = new THREE.Group();
    tilt.rotation.set(THREE.MathUtils.degToRad(tiltX), 0, THREE.MathUtils.degToRad(tiltZ));
    pivot.add(tilt);
    const m = new THREE.Mesh(this.quad, this.addMat(texPath, tint));
    m.scale.set(size, size, 1);
    m.rotation.z = -0.58;
    m.renderOrder = 4;
    tilt.add(m);
    this.scene.add(pivot);
    const lp = new THREE.Vector3(0.45, 0.15, 0).applyMatrix4(pivot.updateMatrixWorld() || pivot.matrixWorld);
    this.light(lp, new THREE.Color(...lightCol), 2.85, 5.6, 0.25);
    this.items.push({ kind: 'slash', obj: pivot, mesh: m, t: 0, dur: 0.25, size });
  }

  /** Lóe sáng starburst quay về camera + chùm tia lửa. */
  burst(pos, tint, size, lightCol, sparks = 10) {
    const m = new THREE.Mesh(this.quad, this.addMat('hd2d/hit_starburst.png', tint, true, true));
    m.position.copy(pos);
    m.scale.setScalar(size * 0.45);
    m.renderOrder = 5;
    this.scene.add(m);
    this.light(pos, new THREE.Color(...lightCol), 3.2, 6.2, 0.26);
    this.items.push({ kind: 'burst', obj: m, mesh: m, t: 0, dur: 0.26, size });
    if (sparks > 0) this.sparks(pos, lightCol, sparks);
  }

  sparks(pos, col, n) {
    const c = new THREE.Color(Math.min(1.5, col[0] + 0.35), Math.min(1.5, col[1] + 0.35), Math.min(1.5, col[2] + 0.35));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.boxGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const len = rand(0.32, 0.72);
      m.scale.set(0.024, 0.024, len);
      m.position.copy(pos);
      const ang = Math.random() * Math.PI * 2, spd = rand(4.2, 10.5);
      const vel = new THREE.Vector3(Math.cos(ang) * spd, rand(1.6, 7.2), Math.sin(ang) * spd * 0.65);
      m.lookAt(pos.clone().add(vel));
      this.scene.add(m);
      this.items.push({ kind: 'spark', obj: m, mesh: m, vel, t: 0, dur: rand(0.22, 0.44), len });
    }
  }

  ember(pos, col = [1.0, 0.64, 0.18]) {
    const m = new THREE.Mesh(this.boxGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.9, 0.55).lerp(new THREE.Color(...col), 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.scale.setScalar(0.055);
    m.position.set(pos.x + rand(-0.18, 0.18), pos.y + rand(-0.08, 0.14), pos.z + rand(-0.18, 0.18));
    this.scene.add(m);
    this.items.push({ kind: 'ember', obj: m, mesh: m, t: 0, dur: rand(0.85, 1.45), phase: Math.random() * 6.28, rise: rand(1.15, 2.05) });
  }

  /** Vòng xung kích nở ra trên mặt đất; onHit(r) được gọi mỗi khung để kiểm tra trúng người chơi. */
  ring(pos, maxR, col, dur = 0.45, onHit = null) {
    const m = new THREE.Mesh(this.torus, new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]).multiplyScalar(1.4), transparent: true, opacity: col[3] ?? 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(pos.x, (pos.y || 0) + 0.14, pos.z);
    m.scale.set(0.3, 1, 0.3);
    this.scene.add(m);
    this.items.push({ kind: 'ring', obj: m, mesh: m, t: 0, dur, maxR, onHit, a: col[3] ?? 0.9 });
  }

  /** Bóng mờ của sprite (lướt né / boss lao tới). */
  ghost(sprite, pos, tint, dur = 0.24) {
    const m = new THREE.Mesh(sprite.mesh.geometry, new THREE.MeshBasicMaterial({
      map: sprite.tex.clone(), color: new THREE.Color(tint[0], tint[1], tint[2]), transparent: true, opacity: tint[3], depthWrite: false, alphaTest: 0.05, side: THREE.DoubleSide,
    }));
    m.material.map.needsUpdate = true;
    m.material.map.repeat.copy(sprite.tex.repeat);
    m.material.map.offset.copy(sprite.tex.offset);
    m.scale.copy(sprite.mesh.scale);
    m.position.copy(pos).add(sprite.mesh.position);
    this.scene.add(m);
    this.items.push({ kind: 'ghost', obj: m, mesh: m, t: 0, dur, a: tint[3] });
  }

  /** Mũi tên ánh sáng bay vòng cung, onArrive() khi tới đích; getTo() cập nhật đích theo mục tiêu di chuyển. */
  arrow(from, to, getTo, onArrive) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: tex('hd2d/arrow_light.png'), color: new THREE.Color(1.32, 1.24, 1.05), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    for (const roll of [0, Math.PI / 2]) {
      const q = new THREE.Mesh(this.quad, mat);
      q.scale.set(2.35, 0.58, 1);
      q.rotation.set(0, Math.PI / 2, 0);
      const r = new THREE.Group();
      r.rotation.z = roll;
      r.add(q);
      g.add(r);
    }
    g.position.copy(from);
    this.scene.add(g);
    const dist = from.distanceTo(to);
    this.items.push({
      kind: 'arrow', obj: g, from: from.clone(), to: to.clone(), getTo, onArrive, t: 0, dur: Math.min(0.55, Math.max(0.24, dist / 16.5)),
      arc: Math.min(1.35, Math.max(0.35, dist * 0.14)), cd: 0.02,
    });
  }

  update(dt) {
    for (const l of this.lights) {
      if (l.userData.busy > 0) {
        l.userData.busy -= dt;
        l.intensity = Math.max(0, l.userData.e * (l.userData.busy / l.userData.dur));
      } else l.intensity = 0;
    }
    const cam = this.camera;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.t += dt;
      const f = Math.min(1, it.t / it.dur);
      const mat = it.mesh?.material;
      switch (it.kind) {
        case 'slash': {
          const e = 1 - Math.pow(1 - f, 2.4);
          it.mesh.rotation.z = -0.58 + 1.08 * e;
          const sc = (0.72 + 0.5 * e) * it.size;
          it.mesh.scale.set(sc, sc, 1);
          mat.opacity = (mat.userData.tint[3] ?? 1) * Math.min(1, Math.max(0, 1 - Math.max(0, (f - 0.3) / 0.7)));
          break;
        }
        case 'burst': {
          it.mesh.quaternion.copy(cam.quaternion);
          const pop = 0.42 + 0.84 * (1 - Math.pow(1 - f, 3));
          it.mesh.scale.setScalar(pop * it.size);
          mat.opacity = (mat.userData.tint[3] ?? 1) * Math.min(1, Math.max(0, 1 - Math.max(0, (f - 0.25) / 0.75)));
          break;
        }
        case 'spark': {
          it.vel.y -= 13.5 * dt;
          it.vel.multiplyScalar(1 - dt * 1.4);
          const np = it.mesh.position.clone().addScaledVector(it.vel, dt);
          it.mesh.lookAt(np);
          it.mesh.position.copy(np);
          mat.opacity = 1 - f;
          it.mesh.scale.set(0.024 * (1 - f * 0.6), 0.024 * (1 - f * 0.6), it.len * (1 - f * 0.45));
          break;
        }
        case 'ember': {
          it.mesh.position.y += it.rise * dt;
          it.mesh.position.x += Math.sin(it.t * 5.2 + it.phase) * 0.45 * dt;
          it.mesh.position.z += Math.cos(it.t * 4.4 + it.phase) * 0.25 * dt;
          it.mesh.scale.setScalar(0.055 * Math.max(0.05, 1 - f * 0.85));
          mat.opacity = (1 - f) * 0.95;
          break;
        }
        case 'ring': {
          const r = 0.3 + (it.maxR - 0.3) * f;
          it.mesh.scale.set(r, 1, r);
          mat.opacity = (1 - f) * it.a;
          if (it.onHit && it.onHit(r, it.mesh.position)) it.onHit = null;
          break;
        }
        case 'ghost':
          mat.opacity = it.a * (1 - f);
          break;
        case 'arrow': {
          if (it.getTo) { const t = it.getTo(); if (t) it.to.copy(t); }
          const cur = it.from.clone().lerp(it.to, f); cur.y += Math.sin(f * Math.PI) * it.arc;
          const nf = Math.min(1, f + 0.06);
          const nxt = it.from.clone().lerp(it.to, nf); nxt.y += Math.sin(nf * Math.PI) * it.arc;
          it.obj.position.copy(cur);
          if (cur.distanceTo(nxt) > 0.01) it.obj.lookAt(nxt);
          it.cd -= dt;
          if (it.cd <= 0) { it.cd = 0.032; this.ember(cur, [1.0, 0.86, 0.36]); }
          if (f >= 1) {
            this.ring(it.to, 1.2, [1.0, 0.94, 0.52, 0.9], 0.25);
            this.burst(it.to, [1.45, 1.24, 0.68, 1], 2.1, [1.0, 0.86, 0.38], 8);
            it.onArrive?.();
          }
          break;
        }
        default: break;
      }
      if (f >= 1) {
        this.scene.remove(it.obj);
        if (it.kind === 'arrow') it.obj.traverse((o) => o.material && o.material.dispose());
        else if (mat) { if (it.kind === 'ghost') mat.map.dispose(); mat.dispose(); }
        this.items.splice(i, 1);
      }
    }
  }
}
