// Chữ hiệu ứng kiểu truyện tranh: chém trúng bật chữ (CHÁT! XOẸT! RẦM!), chém trượt thì "VÈO!" nghiêng kèm vệt gió.
// Chữ trơn, nhỏ, không khung nền (người chơi yêu cầu). Font Bangers (có dấu tiếng Việt).
import { mirror } from './mirror.js';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/bangers/vietnamese-400.css';
import * as THREE from 'three';

const HIT_WORDS = [['CHÁT!', 'XOẸT!', 'BỤP!', 'PHẬP!'], ['XOẸT!', 'KENG!', 'CHÁT!', 'PHẬP!'], ['RẦM!!', 'BÙM!!', 'ẦM!!']];
const MISS_WORDS = ['VÈO!', 'VÈO VÈO!', 'VÚT!'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let styleAdded = false;
function addStyle() {
  if (styleAdded) return;
  styleAdded = true;
  const st = document.createElement('style');
  st.textContent = `
  .comic-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 30; }
  .comic { position: absolute; left: 0; top: 0; transform-origin: 50% 50%; white-space: nowrap; will-change: transform, opacity; }
  .comic b { position: relative; display: block; font-family: 'Bangers', 'Impact', sans-serif; font-weight: 400; letter-spacing: 0.04em;
    -webkit-text-stroke: 0.16em #1a0f0a; paint-order: stroke fill; line-height: 1; }
  .comic.hit b { color: #ffe14a; text-shadow: 0.07em 0.09em 0 #c2361b, 0.12em 0.16em 0 #1a0f0a; }
  .comic.hit.big b { color: #fff1a8; text-shadow: 0.07em 0.09em 0 #d8261a, 0.14em 0.18em 0 #1a0f0a; }
  .comic.miss b { color: #eaf6ff; font-style: italic; -webkit-text-stroke: 0.12em #1d2a3a; text-shadow: 0.08em 0.06em 0 #6aa6d8; }
  .comic svg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); overflow: visible; }
  `;
  document.head.appendChild(st);
}

/** Vệt gió cho chữ chém trượt. */
function windSvg(w, dir) {
  const lines = [];
  for (let i = 0; i < 3; i++) {
    const y = -10 + i * 10, l = w * (0.5 + Math.random() * 0.35);
    const x0 = -dir * (w * 0.15), x1 = x0 - dir * l;
    lines.push(`<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y - 6} ${x1} ${y + 2}" stroke="#eaf6ff" stroke-width="${3 - i * 0.6}" fill="none" stroke-linecap="round" opacity="${0.9 - i * 0.2}"/>`);
  }
  return `<svg width="${w * 2}" height="60" viewBox="${-w} -30 ${w * 2} 60">${lines.join('')}</svg>`;
}

export class Comic {
  constructor(camera, renderer) {
    addStyle();
    this.camera = camera;
    this.renderer = renderer;
    this.layer = document.createElement('div');
    this.layer.className = 'comic-layer';
    document.body.appendChild(this.layer);
    this.items = [];
    this.v = new THREE.Vector3();
  }

  _add(pos, html, cls, size, life, rot, drift) {
    const el = document.createElement('div');
    el.className = 'comic ' + cls;
    el.innerHTML = html;
    el.style.fontSize = size + 'px';
    this.layer.appendChild(el);
    this.items.push({ el, pos: new THREE.Vector3(pos.x, pos.y, pos.z), t: 0, life, rot, drift, cls });
  }

  /** chém trúng: combo 1..3 (3 là đòn mạnh), crit = chữ to hơn */
  hit(pos, combo = 1, crit = false) {
    const big = combo >= 3 || crit;
    const word = crit ? 'CHÍ MẠNG!' : pick(HIT_WORDS[Math.min(2, combo - 1)]);
    const size = big ? 28 : 22;
    const html = `<b>${word}</b>`;
    this._add(pos, html, 'hit' + (big ? ' big' : ''), size, big ? 0.9 : 0.7, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 30);
  }

  /** chữ to giữa trận: đòn kết liễu */
  shout(pos, word) { this._add(pos, `<b>${word}</b>`, 'hit big', 40, 1.5, -6, 0); }

  /** chém trượt: dir = hướng chém trên màn hình (-1 trái, 1 phải) */
  miss(pos, dir = 1) {
    const word = pick(MISS_WORDS);
    const size = 20;
    this._add(pos, windSvg(size * 3, dir) + `<b>${word}</b>`, 'miss', size, 0.55, -dir * 10 + (Math.random() - 0.5) * 8, dir * 70);
  }

  update(dt) {
    const W = innerWidth, H = innerHeight;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.t += dt;
      const k = it.t / it.life;
      if (k >= 1) { it.el.remove(); this.items.splice(i, 1); continue; }
      this.v.copy(it.pos).project(this.camera);
      const x = (this.v.x * mirror.k * 0.5 + 0.5) * W, y = (-this.v.y * 0.5 + 0.5) * H;
      // bật to rồi co về, sau đó trôi lên và mờ dần
      const pop = it.t < 0.08 ? 0.3 + (it.t / 0.08) * 1.1 : it.t < 0.16 ? 1.4 - ((it.t - 0.08) / 0.08) * 0.4 : 1;
      const rise = it.cls === 'miss' ? 0 : -k * 26;
      const dx = it.drift * k;
      const op = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
      it.el.style.opacity = op.toFixed(2);
      it.el.style.transform = `translate(${(x + dx).toFixed(1)}px, ${(y + rise).toFixed(1)}px) translate(-50%, -50%) rotate(${it.rot.toFixed(1)}deg) scale(${pop.toFixed(3)})`;
    }
  }

  clear() { for (const it of this.items) it.el.remove(); this.items.length = 0; }
}
