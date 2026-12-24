// Hình lá, cọng, cánh hoa văng ra khi chém bụi cỏ: vẽ tay từng điểm ảnh, màu lấy từ chính ảnh bụi, cỏ trong assets/env.
// o viền, d tối, m vừa, l sáng, h bóng nắng, v gân, b cành, c lõi cành, 1-3 cánh hoa tối tới sáng.
import * as THREE from 'three';

export const CELL = 16;

const ART = {
  // lá bầu có gân giữa và gân nhánh
  la1: `
.........oo.
......oooho.
....oohllho.
...ohllvlmo.
..ohlvlvmmo.
.ohllvvmmdo.
.ollvvmvmo..
.olvvmmdo...
.ovvvddo....
.obooo......
ob..........
b...........`,
  // lá thon
  la2: `
...........oo
........ooolo
.....ooohlvmo
...oohllvvmo.
..ohlvvvmdo..
.olvvmmddo...
obvoooooo....
b............`,
  // lá non cong một bên
  la3: `
...ooo...
.oohllo..
ohllvlmo.
olvvvmmdo
ommmvvdo.
.oddddvo.
..oooo.b.
.......bo`,
  // lá úa cuộn mép
  la4: `
....ooooo.
..oo33332o
.o332v221o
o32vv2211o
o2v221o1o.
ov2211oo..
.boooo....
b.........`,
  // mảnh lá rách đôi
  la5: `
..oo.o..
.ohlolo.
ohlvomo.
olvvmmo.
ovmmdo..
.ooo....`,
  // nhành ba lá
  nhanh: `
......oo......
.....ohlo.....
....ohlvmo....
.ooo.olvmo.ooo
ohllo.ovo.ohlo
olvvlo.b.olvmo
.ommvvob.ovmo.
..oooobcovoo..
......bcbo....
......bco.....
.....obc......
.....ob.......`,
  // cành gãy, đầu dập sáng
  canh: `
...........co
........oobc.
....b.oobbo..
...ob.obbo...
...obbbo.....
..obbbo......
.ocbo........
occo.........
.oo..........`,
  // ba kiểu cọng cỏ
  co1: `
..............ho
...........oolo.
.........oollo..
.......oollmo...
.....oolvmmo....
...oolvmmdo.....
..olvmmddo......
.ommmddoo.......
odddooo.........
.ooo............`,
  co2: `
...ooooo.....
.oohllllooo..
ohlloooomlmo.
olo.....ommdo
oo.......omdo
..........oddo
...........odo
............o`,
  co3: `
o.........oo
lo......oolo
olo...oolmo.
.omo.olmdo..
.omlolmdo...
..ommmdo....
..odmdo.....
...odo......
...oo.......`,
  // nhánh dương xỉ, lá chét so le
  xi: `
.............oo
.........oo.olo
.....oo.olmolvo
....olmo.omvmo.
.oo..omlovvmloo
olmo..ovvmmmlmo
.omlovvmoommoo.
...ovvmlmoooo..
..ovvoommlo....
.ovo...ooo.....
obo............
oo.............`,
  // bông hoa đứt cuống
  hoa: `
...ooo.....
..o332oo...
.o3332221o.
.o332y21oo.
..o2yy2221o
.o221y1221o
.o21o1o11o.
..oo.v.oo..
.....vo....
....ov.....`,
  canhhoa: `
..ooo.
.o332o
o3322o
o2221o
.o11o.
..oo..`,
  // cành gai
  gai: `
..........oo..
..o......obo..
..bo...oobco..
...boobbco.o..
...obbbcoobo..
..obbcoo..o...
o.obco........
bobco.........
.obbo.........
.obo..........`,
};

const PAL = {
  bush: { o: '2f3427', d: '3d5c39', m: '4d6f3b', l: '8fb739', h: 'c3d45e', v: '638f38', b: '493223', c: 'a78257', 1: 'a78257', 2: 'ddbb72', 3: 'f8eab5', y: 'e9b756' },
  grass: { o: '182816', d: '34451f', m: '465a28', l: '667a34', h: '929c4c', v: '5a6e2e', b: '34451f', c: '929c4c', 1: '6b6a34', 2: '929c4c', 3: 'b8b866', y: 'b8b866' },
  fern: { o: '3b342f', d: '57813a', m: '6f9a37', l: '8fb739', h: 'b9d45c', v: '7ea837', b: '493223', c: 'a78257', 1: '57813a', 2: '7ea837', 3: '8fb739', y: 'b9d45c' },
  flower: { o: '312840', d: '3d5c39', m: '4d6f3b', l: '638f38', h: '8fb739', v: '4d6f3b', b: '493223', c: 'a78257', 1: '7a479a', 2: '9055b3', 3: 'c47cdd', y: 'e9b756' },
  thorns: { o: '221d2e', d: '3e374c', m: '544356', l: '716881', h: 'a396b2', v: '544356', b: '544356', c: 'a396b2', 1: '3b342f', 2: '544356', 3: '716881', y: 'a396b2' },
};

/** Mỗi loại cây: ảnh nhận dạng, số mảnh văng, bề cao, và các hình [tên, tỉ lệ]. */
export const KINDS = {
  bush: { re: /env\/bush\.png/, n: 46, h: 0.85, r: 0.5, mix: [['la1', 5], ['la2', 5], ['la3', 5], ['la4', 1.5], ['la5', 3], ['nhanh', 2.5], ['canh', 2]] },
  grass: { re: /grass_clump|env\/tuft_/, n: 18, h: 0.35, r: 0.45, mix: [['co1', 5], ['co2', 3], ['co3', 3], ['la5', 1]] },
  fern: { re: /env\/fern\.png/, n: 16, h: 0.4, r: 0.3, mix: [['xi', 6], ['la2', 2], ['la5', 3]] },
  flower: { re: /env\/flower\.png/, n: 14, h: 0.35, r: 0.15, mix: [['hoa', 1.5], ['canhhoa', 6], ['la2', 2], ['co1', 1]] },
  thorns: { re: /env\/thorns\.png/, n: 16, h: 0.5, r: 0.35, mix: [['gai', 5], ['canh', 3], ['la4', 2]] },
};
export const kindOf = (tex) => Object.keys(KINDS).find((k) => KINDS[k].re.test(tex));

/** Ghép mọi hình vào một ảnh; trả về {tex, cols, rows, pick(loại) -> ô ngẫu nhiên [cột, hàng, hình]}. */
export function leafAtlas() {
  const names = Object.keys(ART), kinds = Object.keys(KINDS), cv = document.createElement('canvas');
  cv.width = names.length * CELL; cv.height = kinds.length * CELL;
  const g = cv.getContext('2d');
  names.forEach((name, i) => {
    const rows = ART[name].trim().split('\n'), w = Math.max(...rows.map((r) => r.length)), x0 = (CELL - w) >> 1, y0 = (CELL - rows.length) >> 1;
    kinds.forEach((k, j) => rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      g.fillStyle = '#' + PAL[k][c];
      g.fillRect(i * CELL + x0 + x, j * CELL + y0 + y, 1, 1);
    })));
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const pick = (kind) => {
    const { mix } = KINDS[kind];
    let r = Math.random() * mix.reduce((s, [, w]) => s + w, 0);
    const name = (mix.find(([, w]) => (r -= w) < 0) ?? mix[0])[0];
    return [names.indexOf(name), kinds.indexOf(kind), name];
  };
  return { tex, cv, cols: names.length, rows: kinds.length, pick };
}
