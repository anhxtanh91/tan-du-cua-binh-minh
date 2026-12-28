// Bến Thuyền Gió: làng chài nhà sàn trên vịnh phía đông. Gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import { PALMS } from '../map/stilts.js';
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { FAR, seaMaterial } from '../map/sea.js';
import { models } from './models.js';
import { TALK, makePeople } from './people.js';
import { SEA, TERRACES, WORLD, deep, district, floor, height, level, makePlan, shore } from './plan.js';

const NAMES = { 'nhà trưởng làng': 'Nhà Trưởng Làng', 'nhà hải đồ': 'Nhà Hải Đồ', 'quán cá nướng': 'Quán Cá Nướng', 'nhà thuốc biển': 'Nhà Thuốc Biển', 'xưởng thuyền': 'Xưởng Thuyền', 'nhà lưới': 'Nhà Lưới' };
const ABOUT = {
  'nhà trưởng làng': 'Căn nhà cao nhất làng, đứng trên cái sàn đầu tiên người ta dựng ở đây. Đèn trên chòi không bao giờ tắt.', 'nhà hải đồ': 'Trên da cá phơi khô vẽ chi chít luồng nước. Góc đông bắc để trắng, chỉ ghi hai chữ: nước đen.', 'quán cá nướng': 'Khói cá thơm nức cả sàn. Không có bảng giá, ăn xong thì để lại thứ gì mình có.',
  'nhà thuốc biển': 'Rong khô, muối tro và mật san hô xếp kín kệ. Mùi vừa mặn vừa đắng.', 'xưởng thuyền': 'Ván đang ngâm, nhựa đang đun. Chiếc xuồng dở dang trong kia đã có sẵn tên người nhận.', 'nhà lưới': 'Lưới treo từ xà xuống như mưa. Mỗi nhà một kiểu nút, nhìn nút là biết lưới của ai.',
};
const SPOTS = { square: [0, 9.6], beach: [-19, 40], middle: [1, 0.6], chief: [2.4, -15.4], north: [-7, -34], east: [28, 12.4], eastdeck: [29, -1], tower: [45.6, -18.6], docks: [28, 21], pier: [44, 19], west: [-25, 4.6], westdeck: [-24, -8.4], yard: [-42, -17.6], cove: [-46, 8] };

/** Mặt biển của trang riêng; trên bản đồ lớn thì biển có sẵn (map/shorefit.js uốn bờ cho khớp). */
function water(grp) {
  const X0 = -190, X1 = 230, Z0 = -230, Z1 = 170, S = 2, nx = (X1 - X0) / S, nz = (Z1 - Z0) / S, pos = [], a = [], d = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * S, z = Z0 + j * S, s = shore(x, z);
    pos.push(x, -SEA, z); a.push(Math.max(0, Math.min(FAR, s))); d.push(-level(x, z) - SEA);
    if (i < nx && j < nz) { const n = j * (nx + 1) + i; ix.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2); }
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, zero = new Float32Array(n), attr = (k, v, s = 1) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  attr('position', pos, 3); attr('uv', new Float32Array(n * 2), 2); attr('shore', a); attr('deepness', d); attr('calm', zero); attr('fresh', zero);
  g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, seaMaterial()); m.receiveShadow = true; m.renderOrder = -1; m.frustumCulled = false;
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2).translate(0, -2.5, -60), customLambert({}, 'diffuseColor.rgb = vec3(0.035, 0.075, 0.075) * (0.7 + 0.5 * vnoise(vWpos.xz * 0.8));'));
  grp.add(m, bed);
}
export const BENGIO = {
  WORLD, TERRACES, height, level, floor, deep, district, makePlan, makePeople, models, more() {}, load() {}, TALK, ABOUT, NAMES, SPOTS, images: PALMS, start: SPOTS.beach, heart: [-19, 40], sea: null, water,
  LABELS: [['CHỢ NỔI', 0, 10], ['SÀN GIỮA', 1, -4], ['XÓM SÀN CAO', 0, -30], ['XÓM ĐÔNG', 29, -6], ['XÓM TÂY', -26, -6], ['BẾN CÁ', 28, 20], ['BÃI THUYỀN', -26, 38]],
  whole: true,      // nhà nhỏ, thấp: che Kael thì vẫn đứng nguyên, chỉ hiện bóng cậu (batch.js)
  hint: 'Bấm M để mở bản đồ làng', F2: 'Trang này chỉ để xem riêng làng, chế độ xây dựng nằm ở bản đồ lớn',
};

