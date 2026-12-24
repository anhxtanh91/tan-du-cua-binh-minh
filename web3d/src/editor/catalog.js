// Danh mục vật đặt được. "spr:" là ảnh (cây, đá, đồ vật đứng), còn lại là vật 3D có sẵn trong thế giới,
// gọi bằng vị trí của nó (map/prefabs.js) nên không phụ thuộc tên nút lúc nướng. "rào:a+b+…" ghép nhiều mảnh thành một nhịp rào.
export const CATALOG = [
  ['Thác nước', [['Thác đổ theo vách', 'thác'], ['Đồi có thác', 'núi:woods|-117.9|-0.5|-24.2|32']]],
  ['Nhà', [
    ['Nhà mái đỏ', 'village|16.2|1.4|0.7|10'], ['Nhà mái đỏ rộng', 'village|29.2|0|5.9|12'], ['Nhà mái đỏ có cửa trời', 'village|27.8|2.3|-20.1|14'], ['Nhà mái đỏ có hiên', 'village|-6|1.4|-10.2|17'], ['Nhà mái đỏ lớn', 'village|6.8|0|11.8|21'],
    ['Nhà mái xanh', 'village|-19|1.4|7.5|10'], ['Nhà mái xanh 2', 'village|16.5|0|11.6|10'], ['Nhà mái xanh lớn', 'village|5|1.4|-9.4|24'], ['Nhà Thờ', 'village|-14.5|2.1|-14.6|163'], ['Lò rèn', 'village|-8.7|1.2|7.3|60'],
  ]],
  ['Nhà thị trấn', [
    ['Nhà phố đá', 'xây:nhà đá'], ['Nhà phố gạch', 'xây:nhà gạch'], ['Quán trọ lớn', 'xây:quán trọ'], ['Quán rượu khung gỗ', 'xây:quán rượu'], ['Nhà hồi gỗ', 'xây:nhà hồi gỗ'], ['Dãy phố ba căn', 'xây:dãy phố'],
  ]],
  ['Tường gỗ cao', [['Tường cọc gỗ', 'xây:tường cọc'], ['Tường cọc ngắn', 'xây:tường cọc ngắn'], ['Tường ván gỗ', 'xây:tường ván'], ['Cổng gỗ', 'xây:cổng gỗ']]],
  ['Cầu ngắn', [['Cầu gỗ ngắn', 'xây:cầu gỗ 4'], ['Cầu gỗ vừa', 'xây:cầu gỗ 7'], ['Cầu đá ngắn', 'xây:cầu đá 4'], ['Cầu đá vừa', 'xây:cầu đá 7']]],
  ['Hàng rào', [
    ['Hàng rào gỗ', 'rào:village|11.5|1.4|-5.2|1+village|13.5|1.4|-5.2|1+village|12.5|1.8|-5.2|1+village|12.5|1.5|-5.2|1'],
    ['Hàng rào gỗ dài', 'rào:village|11.5|1.4|-12.9|1+village|13.6|1.4|-12.9|1+village|15.6|1.4|-12.9|1+village|17.7|1.4|-12.9|1+village|19.8|1.4|-12.9|1+village|15.6|1.8|-12.9|1+village|15.6|1.5|-12.9|1'],
    ['Hàng rào thấp', 'spr:env/fence.png'],
  ]],
  ['Công trình', [
    ['Giếng làng', 'village|0|0.8|-0.1|82'], ['Giếng cổ', 'well|-83.7|-0.5|39|68'], ['Bảng tin', 'village|3|1.4|-2.1|23'], ['Sạp hoa quả', 'village|11.8|1.4|-1.6|59'], ['Quầy gỗ', 'village|34|0|24|27'], ['Nghĩa trang', 'village|15|0|-26.6|61'],
    ['Cầu gỗ dài', 'woods|-71.4|-3.4|-1|202'], ['Cầu gỗ dọc', 'woods|-82.8|-3.4|15.4|181'], ['Bậc thang gỗ', 'village|0|-0.1|6.1|1'], ['Mỏm đất có thông', '|53.9|-0.5|-12.1|13'], ['Mỏm đất cao', '|48.9|-0.5|34|13'],
    ['Cột đèn', 'village|22.1|1.4|0.3|2'], ['Ghế dài', 'village|-3.4|1.4|-2.1|11'], ['Dây phơi đồ', 'village|-2.2|1.4|-10.4|1'], ['Rương gỗ', 'village|-17.2|1.4|9.8|1'], ['Thùng ong', 'village|37|0|25.1|1'],
  ]],
  ['Cây', [
    ['Thông 1', 'spr:hd2d/octo/pine_0.png'], ['Thông 2', 'spr:hd2d/octo/pine_1.png'], ['Thông 3', 'spr:hd2d/octo/pine_2.png'], ['Thông 4', 'spr:hd2d/octo/pine_3.png'],
    ['Sồi', 'spr:env/tree_oak.png'], ['Bạch dương', 'spr:env/tree_birch.png'], ['Cây ăn quả', 'spr:env/tree_fruit.png'], ['Anh đào', 'spr:hd2d/octo/dawn_cherry.png'], ['Cây khô', 'spr:env/tree_dead.png'],
    ['Bụi cây', 'spr:env/bush.png'], ['Dương xỉ', 'spr:env/fern.png'], ['Cỏ cao', 'spr:hd2d/octo/grass_clump.png'], ['Hoa', 'spr:env/flower.png'], ['Nấm', 'spr:env/mushroom.png'], ['Bụi gai', 'spr:env/thorns.png'],
  ]],
  ['Đá, gỗ', [['Đá to', 'spr:env/rock.png'], ['Đá vừa', 'spr:env/rock2.png'], ['Đá nhỏ', 'spr:env/stone.png'], ['Gốc cây', 'spr:env/stump.png'], ['Khúc gỗ', 'spr:env/log.png']]],
  ['Đồ vật', [
    ['Thùng gỗ', 'spr:env/crates.png'], ['Đống rơm', 'spr:env/hay.png'], ['Xe đẩy', 'spr:env/cart.png'], ['Xe hàng', 'spr:env/wagon.png'], ['Biển chỉ đường', 'spr:env/sign.png'],
    ['Lều 1', 'spr:hd2d/octo/tent_a.png'], ['Lều 2', 'spr:hd2d/octo/tent_b.png'], ['Lửa trại', 'spr:env/campfire.png'], ['Giá vũ khí', 'spr:env/weapon_rack.png'], ['Tháp đổ', 'spr:hd2d/octo/tower_ruin.png'], ['Miếu đá', 'spr:hd2d/octo/grove_shrine.png'],
    ['Bắp cải', 'spr:hd2d/crop_cabbage.png'], ['Hành', 'spr:hd2d/crop_onion.png'], ['Mầm cây', 'spr:hd2d/crop_sprout.png'],
  ]],
];

/** Vật có phần nằm dưới mặt đất (chân cầu, chân mỏm đất): hạ xuống khi đặt. */
export const SINK = { 'woods|-71.4|-3.4|-1|202': -3.4, 'woods|-82.8|-3.4|15.4|181': -3.4, '|53.9|-0.5|-12.1|13': -0.5, '|48.9|-0.5|34|13': -0.5, 'well|-83.7|-0.5|39|68': -0.5, 'village|0|0.8|-0.1|82': -0.6, 'village|0|-0.1|6.1|1': -0.1 };
