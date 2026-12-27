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
    ['Giếng làng', 'village|0|0.8|-0.1|82'], ['Giếng cổ', 'well|-83.7|-0.5|39|68'], ['Bảng tin', 'village|3|1.4|-2.1|23'], ['Sạp hoa quả', 'village|11.8|1.4|-1.6|59'], ['Quầy gỗ', 'village|34|0|24|27'], ['Nghĩa trang', 'village|22|0|43|61'],
    ['Cầu gỗ dài', 'woods|-71.4|-3.4|-1|202'], ['Cầu gỗ dọc', 'woods|-82.8|-3.4|15.4|181'], ['Bậc thang gỗ', 'village|0|-0.1|6.1|1'], ['Mỏm đất có thông', '|53.9|-0.5|-12.1|13'], ['Mỏm đất cao', '|48.9|-0.5|34|13'],
    ['Cột đèn', 'village|22.1|1.4|0.3|2'], ['Ghế dài', 'village|-3.4|1.4|-2.1|11'], ['Dây phơi đồ', 'village|-2.2|1.4|-10.4|1'], ['Rương gỗ', 'village|-17.2|1.4|9.8|1'], ['Thùng ong', 'village|37|0|25.1|1'],
  ]],
  ['Đảo ngoài khơi (hải chiến)', [['Đảo vách đá có nhà', 'đảo:cliff|28|0.9|2'], ['Đảo có hải đăng', 'đảo:cliff|30|1|3'], ['Đảo cọ', 'đảo:palm|24|0.9|2'], ['Đảo cọ có rương', 'đảo:palm|26|0.8|5'], ['Rạn đá, san hô', 'đảo:rock|15|1|4']]],
  ['Chặn đường theo cốt truyện', [
    ['Dải sương', 'sương:chắn'], ['Cầu gãy nhịp giữa', 'xây:cầu gãy'], ['Lính gác', 'người:guard1'], ['Lính gác 2', 'người:guard2'], ['Lính giáp nặng', 'người:iron_guard'], ['Đống đá hộc', 'xây:đá hộc'], ['Đèn Elf đã tắt', 'xây:đèn tắt'], ['Cờ đen', 'xây:cờ đen'], ['Thùng thuốc nổ', 'xây:thùng nổ'],
  ]],
  ['Lối leo lên vách', [['Bậc đá', 'xây:bậc đá'], ['Đường dốc', 'xây:đường dốc']]],
  ['Vật chắn đường', [
    ['Đá tảng to', 'xây:đá tảng'], ['Đá tảng phủ rêu', 'xây:đá tảng rêu'], ['Đống đá tảng', 'xây:đống đá tảng'], ['Dãy đá chắn đường', 'xây:dãy đá 4'], ['Dãy đá chắn dài', 'xây:dãy đá 8'],
    ['Đất đá lở từ núi', 'xây:lở núi'], ['Đất đá lở từ núi, rộng', 'xây:lở núi rộng'], ['Đất đá sạt lở', 'xây:sạt lở 5'], ['Đất đá sạt lở rộng', 'xây:sạt lở 9'], ['Hố sụp', 'xây:hố sụp'], ['Đường sụp', 'xây:đường sụp'], ['Cây to đổ ngang', 'xây:cây đổ'],
  ]],
  ['Làng chài nhà sàn', [
    ['Cả xóm chài (dựng sẵn)', 'xây:làng chài'], ['Góc làng chài (dựng sẵn)', 'xây:góc làng chài'], ['Xóm chài lúc chiều (dựng sẵn)', 'xây:xóm chài chiều'],
    ['Nhà hai tầng mái', 'xây:nhà hai tầng mái'], ['Nhà mái vòm dây leo, cờ đỏ', 'xây:nhà vòm dây leo'], ['Chòi tre nhiều tầng', 'xây:chòi tre tầng'], ['Thang tre dựng', 'xây:thang tre dựng'], ['Ván bắc ngang', 'xây:ván bắc'], ['Cọc neo', 'xây:cọc neo'],
    ['Đèn kính xanh', 'xây:đèn kính xanh'], ['Rương gỗ', 'xây:rương gỗ'], ['Đống hàng', 'xây:đống hàng'], ['Ghế nằm', 'xây:ghế nằm'], ['Bình sứ', 'xây:bình sứ'], ['Cờ đuôi nheo', 'xây:cờ đuôi nheo'],
    ['Nhà sàn mái xoè', 'xây:nhà sàn rộng'], ['Nhà sàn mái vòm', 'xây:nhà sàn vòm'], ['Nhà sàn cao mái xoè', 'xây:nhà sàn rộng cao'], ['Nhà sàn cao mái vòm', 'xây:nhà sàn vòm cao'], ['Nhà tròn mái rơm xoè', 'xây:nhà rơm rộng'], ['Nhà tròn mái rơm vòm', 'xây:nhà rơm vòm'],
    ['Sàn tre 4 m', 'xây:sàn tre 4'], ['Sàn tre 8 m', 'xây:sàn tre 8'], ['Sàn tre cao 4 m', 'xây:sàn tre cao 4'], ['Sàn tre cao 8 m', 'xây:sàn tre cao 8'], ['Lối ván', 'xây:lối ván'], ['Cầu thang tre', 'xây:thang tre'], ['Lan can tre', 'xây:lan can tre'],
    ['Dù rơm', 'xây:dù rơm'], ['Quầy trái cây', 'xây:quầy trái cây'], ['Quầy trái cây có dù', 'xây:quầy dù rơm'], ['Thuyền trái cây', 'xây:thuyền trái cây'], ['Xuồng con', 'xây:xuồng con'], ['Dây phơi quần áo', 'xây:dây phơi'], ['Giá phơi vải', 'xây:giá phơi vải'], ['Dây cá khô', 'xây:dây cá khô'], ['Cờ làng chài', 'xây:cờ làng chài'], ['Cột đèn tre', 'xây:cột đèn tre'],
    ['Thùng trái cây', 'xây:thùng trái cây'], ['Giỏ trái cây', 'xây:giỏ trái cây'], ['Bình gốm', 'xây:bình gốm'], ['Thảm đỏ', 'xây:thảm đỏ'], ['Thảm xanh', 'xây:thảm xanh'], ['Cây dừa', 'xây:cây cọ'], ['Cây dừa nghiêng', 'xây:cây cọ nghiêng'], ['Cây dừa cao', 'xây:cây cọ cao'], ['Bụi dừa', 'xây:bụi cọ'], ['Gò cọ trên nước', 'xây:gò cọ'],
  ]],
  ['Bến cảng, biển', [
    ['Thuyền chèo', 'xây:thuyền chèo'], ['Thuyền buồm câu cá', 'xây:thuyền buồm'], ['Tàu buồm lớn', 'xây:tàu lớn'], ['Thuyền rồng buồm sọc', 'xây:thuyền rồng'], ['Thuyền buồm đậu cảng (cuộn buồm)', 'xây:thuyền buồm cuộn'], ['Tàu lớn đậu cảng (cuộn buồm)', 'xây:tàu lớn cuộn'], ['Thuyền rồng đậu cảng (cuộn buồm)', 'xây:thuyền rồng cuộn'], ['Thuyền độc mộc', 'xây:độc mộc'], ['Thuyền độc mộc có phao', 'xây:độc mộc phao'], ['Thuyền độc mộc có mui', 'xây:độc mộc mui'], ['Bè tre', 'xây:bè tre'], ['Bè gỗ', 'xây:bè gỗ'], ['Bè gỗ có buồm', 'xây:bè buồm'], ['Bè có chòi lá', 'xây:bè chòi'], ['Cầu cảng', 'xây:cầu cảng 4'], ['Cầu cảng dài', 'xây:cầu cảng 8'], ['Sàn cảng rộng', 'xây:sàn cảng'], ['Hải đăng', 'xây:hải đăng'], ['Hải đăng lớn', 'xây:hải đăng lớn'], ['Chòi câu trên nước', 'xây:chòi câu'], ['Giá phơi lưới', 'xây:giá lưới'], ['Giá phơi cá', 'xây:giá cá'], ['Cần cẩu gỗ', 'xây:cần cẩu'], ['Mỏ neo', 'xây:mỏ neo'],
  ]],
  ['Thành đá, tháp', [
    ['Tường thành', 'xây:tường thành'], ['Tường thành đổ', 'xây:tường thành đổ'], ['Tháp thành', 'xây:tháp thành'], ['Cổng thành', 'xây:cổng thành'], ['Tháp canh gỗ', 'xây:tháp canh'], ['Tháp pháp sư', 'xây:tháp pháp sư'],
  ]],
  ['Nông trại', [
    ['Cối xay gió', 'xây:cối xay gió'], ['Nhà cối xay nước', 'xây:cối xay nước'], ['Nhà kho đỏ', 'xây:nhà kho'], ['Nhà tranh', 'xây:nhà tranh'], ['Chuồng gà', 'xây:chuồng gà'], ['Bù nhìn', 'xây:bù nhìn'], ['Ruộng lúa mì', 'xây:ruộng lúa'], ['Ruộng rau', 'xây:ruộng rau'], ['Ruộng lúa mì rộng 12 x 9 m', 'xây:ruộng lúa rộng'], ['Ruộng rau rộng 12 x 9 m', 'xây:ruộng rau rộng'], ['Giàn nho', 'xây:giàn nho'], ['Máng nước', 'xây:máng nước'], ['Xe bò chở rơm', 'xây:xe bò'], ['Kiện cỏ khô', 'xây:cỏ khô'], ['Đống củi', 'xây:đống củi'],
  ]],
  ['Trường đua ngựa', [
    ['Rào đua 4 m', 'xây:rào đua 4'], ['Rào đua 8 m', 'xây:rào đua 8'], ['Khán đài', 'xây:khán đài'], ['Cổng xuất phát', 'xây:cổng đua'], ['Cổng xuất phát hẹp', 'xây:cổng đua hẹp'], ['Vạch đích', 'xây:vạch đích'], ['Cột cờ đua', 'xây:cột cờ đua'], ['Chuồng ngựa', 'xây:chuồng ngựa'], ['Biển chuồng ngựa', 'xây:biển chuồng ngựa'], ['Thân cây chắn đường', 'xây:cây chắn đua'], ['Biển mũi tên', 'xây:mũi tên đua'],
  ]],
  ['Chợ', [
    ['Sạp rau quả', 'xây:sạp rau'], ['Sạp cá', 'xây:sạp cá'], ['Sạp bánh mì', 'xây:sạp bánh'], ['Sạp vải', 'xây:sạp vải'], ['Sạp vũ khí', 'xây:sạp vũ khí'], ['Lều bói toán', 'xây:lều bói'],
  ]],
  ['Quảng trường, sân nhà', [
    ['Đài phun nước', 'xây:đài phun'], ['Tượng hiệp sĩ', 'xây:tượng hiệp sĩ'], ['Chòi nghỉ mát', 'xây:chòi nghỉ'], ['Giếng có mái', 'xây:giếng mái'], ['Bàn ăn ngoài trời', 'xây:bàn ăn'], ['Chồng thùng rượu', 'xây:chồng thùng'], ['Chồng hòm', 'xây:chồng hòm'], ['Cột cờ', 'xây:cột cờ'], ['Biển chỉ đường gỗ', 'xây:biển gỗ'], ['Bồn hoa', 'xây:bồn hoa'], ['Xích đu', 'xây:xích đu'], ['Đe và giá kiếm', 'xây:đe rèn'], ['Cổng đèn lồng', 'xây:cổng đèn'],
  ]],
  ['Phế tích, phép thuật', [
    ['Cột đá cổ', 'xây:cột đá'], ['Cột đá gãy', 'xây:cột gãy'], ['Cổng vòm đổ', 'xây:cổng đổ'], ['Vòng đá cổ', 'xây:vòng đá'], ['Cổng dịch chuyển', 'xây:cổng dịch chuyển'], ['Cụm tinh thể', 'xây:tinh thể'], ['Bàn thờ cổ', 'xây:bàn thờ'], ['Tượng vỡ', 'xây:tượng vỡ'], ['Mộ đá', 'xây:mộ'], ['Mộ đá một bia tròn', 'xây:bia mộ tròn'], ['Mộ đá một bia chữ thập', 'xây:bia mộ chữ thập'], ['Mộ mới đắp', 'xây:mộ mới'],
  ]],
  ['Trại lính, hang ổ', [
    ['Lều vải', 'xây:lều lính'], ['Bếp lửa trại', 'xây:lửa trại'], ['Đuốc đứng', 'xây:đuốc'], ['Hàng cọc nhọn', 'xây:cọc nhọn'], ['Hình nộm tập kiếm', 'xây:hình nộm'], ['Bia tập bắn', 'xây:bia tập'], ['Cũi sắt', 'xây:cũi sắt'], ['Máy bắn đá', 'xây:máy bắn đá'],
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
