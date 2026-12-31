// Bảng của trận giữ cầu, nằm trong khung 480 x 270 của giao diện chung (engine/ui.js): phòng tuyến, tù và đã hồi chưa.
// Cố ý không báo đợt mấy, không báo còn bao lâu: người chơi chỉ biết phải giữ.
const CSS = /* css */`
#brg { position: absolute; inset: 0; pointer-events: none; }
#brg .top { position: absolute; left: 140px; top: 6px; width: 200px; }
#brg .line { left: 0; top: 4px; width: 200px; height: 9px; } #brg .line .fill { background: linear-gradient(#a6ecd3, #3f9a82); transition: width .25s; } #brg .line.low .fill { background: linear-gradient(#ef6a4a, #a3281a); } #brg .line.hurt { animation: brg .3s; } @keyframes brg { 30% { transform: translateX(-3px); } 70% { transform: translateX(3px); } }
#brg .horn { position: absolute; right: 8px; bottom: 34px; width: 84px; text-align: right; font-size: 7px; color: #f2ebdb; } #brg .horn .bar { right: 0; left: auto; top: 11px; width: 84px; height: 5px; } #brg .horn .fill { background: #6f7f8a; } #brg .horn.ok .fill { background: #bff4e4; } #brg .horn.ok { color: #d6fff2; }
#c1.brg #c1-map, #c1.brg #c1-clock, #ui:has(#c1.brg) #ui-obj, #c1.cut #c1-gold, #c1.cut #c1-items, #c1.cut #c1-skills { display: none; } #ui:has(#c1.brg) #ui-toast { top: 58px !important; } #ui:has(#c1.brg) #ui-boss { top: 40px; } #ui.boxed #brg .horn { visibility: hidden; }
`;
export class BattleHud {
  constructor(root) {
    if (!document.getElementById('brg-css')) { const st = document.createElement('style'); st.id = 'brg-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = this.el = document.createElement('div'); el.id = 'brg'; el.style.display = 'none';
    el.innerHTML = '<div class="top"><div class="bar line"><div class="fill"></div><div class="tag ol">PHÒNG TUYẾN</div><div class="val ol"></div></div></div><div class="horn"><span class="ol">T: tù và gọi mưa tên</span><div class="bar"><div class="fill"></div></div></div>';
    root.prepend(el); const $ = (q) => el.querySelector(q); this.q = { line: $('.line'), lineF: $('.line .fill'), val: $('.line .val'), horn: $('.horn'), hornF: $('.horn .fill') };
  }
  show(on) { this.el.style.display = on ? '' : 'none'; }
  set({ line, horn }) {
    const q = this.q, k = [Math.ceil(line), horn.toFixed(2)].join(); if (k === this.k) return; this.k = k;
    q.lineF.style.width = `calc(${Math.max(0, line)}% - 2px)`; q.val.textContent = Math.ceil(line); q.line.classList.toggle('low', line < 35); q.hornF.style.width = `calc(${horn * 100}% - 2px)`; q.horn.classList.toggle('ok', horn >= 1);
  }
  hurt() { const c = this.q.line.classList; c.remove('hurt'); void this.q.line.offsetWidth; c.add('hurt'); }
  dispose() { this.el.remove(); }
}
