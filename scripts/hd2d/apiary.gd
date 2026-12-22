extends RefCounted
const B=preload("res://scripts/hd2d/ch1_builders.gd")
const Woods=preload("res://scripts/hd2d/woods_big.gd")
const OAK=Woods.ANCHORS["bee_oak"]
var flight:=PackedVector2Array()
const HOME=Vector3(34,0,26)
const KEY="sq05"
var q
var h
var orin
var hive
var smoker
var swarm=[]
var remaining:=0.0
var normal_hp:=100.0

func mat(c:String):
	var m:=StandardMaterial3D.new()
	m.albedo_color=Color(c)
	return m

func build(side):
	q=weakref(side)
	h=side.h
	var village=h._zone_roots.village
	var woods=h._zone_roots.woods
	orin=h._spawn_npc_in("village","beekeeper","Orin • Nuôi ong","farmer",HOME,0)
	var shed:=Node3D.new()
	village.add_child(shed)
	shed.position=Vector3(34,preload("res://scripts/hd2d/village_levels.gd").ground_y(34,24),24)
	var oak=mat("684329")
	var straw=mat("c89240")
	var tar=mat("25152e")
	for x in [-1.4,1.4]:
		for z in [-1,1]:
			B.add_box(shed,Vector3(x,1.1,z),Vector3(.14,2.2,.14),oak)
		for i in 6:
			B.add_box(shed,Vector3(x*.22*(i+.5),2.85-i*.13,0),Vector3(.38,.2,3.1),straw if i%2 else mat("ab7236"),false)
	for i in 8:
		B.add_box(shed,Vector3(0,.16+i*.27,-1),Vector3(2.8,.25,.09),oak,false)
	B.add_box(shed,Vector3(0,.48,.5),Vector3(2,.95,.7),oak)
	B.add_cyl(shed,Vector3(.6,1.17,.5),.17,.26,.46,mat("a15c37"))
	B.add_cyl(shed,Vector3(.6,1.41,.5),.15,.15,.03,tar)
	smoker=B.add_cyl(orin,Vector3(.39,.87,.26),.12,.16,.36,mat("777268"))
	B.add_cyl(smoker,Vector3(0,.24,0),.04,.14,.14,oak)
	var route=Array(Woods.PATHS["main"]).duplicate()
	route[0]=Vector2(55.6,4)
	route.append_array(Woods.PATHS["grove"].slice(1,4))
	route.append(Vector2(-35,-6))
	route.append(Vector2(OAK.x,OAK.z))
	flight=Woods.smooth(route,.5)
	B.add_prop_spr(woods,"res://assets/env/tree_dead.png",OAK+Vector3(-.45,0,-.45),.043,false)
	B.add_prop_spr(woods,"res://assets/env/stump.png",OAK,.055,false)
	hive=Node3D.new()
	woods.add_child(hive)
	hive.position=OAK+Vector3(0,0,.5)
	for i in 8:
		var r=.23+.42*sin(i*PI/8)
		B.add_cyl(hive,Vector3(.03*sin(i),.38+i*.16,0),r*.96,r,.18,mat("bb7939") if i%2 else mat("945022"))
	for i in 5:
		B.add_cyl(hive,Vector3((i-2)*.21,.72,.65-abs(i-2)*.06),.09,.035,.47+.27*sin(i*4),tar)
	var tex=bee_texture()
	B.add_cyl(hive,Vector3(0,1.03,.63),.155,.155,.095,tar).rotation.x=PI/2
	for i in 65:
		var bee:=Sprite3D.new()
		bee.texture=tex
		bee.pixel_size=.009
		bee.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		bee.texture_filter=BaseMaterial3D.TEXTURE_FILTER_NEAREST
		(village if i<29 else woods).add_child(bee)
		swarm.append(bee)
	hive.visible=side.st(KEY)==1
	if side.st(KEY)==1: spawn()
	if side.sq(KEY)=="MOVE": relocate()
	remaining=float(SaveManager.g("ch01_side/honey_time",0))
	if remaining>0: reduce_hp()

func bee_texture():
	var img=Image.create(24,18,false,Image.FORMAT_RGBA8)
	var rows=["..ccccc..........ccccc..",".cwwwccc........cccwwwc.",".cwwwwccc......cccwwwwc.","..ccwwwccc....cccwwwcc..","...ccccccckkkkccccccc...",".......kkkyyykkk........","......kyyyoooyyyk.......",".....kkkrrrrrrkkkk......",".....krwrkkkkrwrk.......",".....krrrkkkkrrrk.......","....k.kkkkkkkkkk.k......","...k..kyyyyyyyyk..k.....","......kkkoookkkk........",".......kyyyyyyk.........","........kkkkkk..........","..........kk............","..........k............."]
	var colors={"c":"a79aad","w":"e4eeff","k":"24162d","y":"ffca48","o":"b56128","r":"f33959"}
	for y in rows.size():
		for x in rows[y].length():
			if colors.has(rows[y][x]): img.set_pixel(x,y,Color(colors[rows[y][x]]))
	return ImageTexture.create_from_image(img)

func spawn():
	hive.show()
	var queen=q.get_ref()._spawn_enemy("woods","queen",{"display_name":"Ong Chúa Đột Biến","max_hp":135.0,"dmg":13.0,"speed":3.7,"gold_drop":0,"venom":true,"bounds":Rect2(OAK.x-5,OAK.z-4,10,12),"sheet_path":""},OAK+Vector3(0,0,1.6))
	queen._spr.texture=swarm[0].texture
	queen._spr.pixel_size=.085
	queen._spr.offset=Vector2(0,12)
	queen._spr.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	queen.died.connect(defeated)

func defeated():
	var side=q.get_ref()
	if side.st(KEY)!=1: return
	side.set_st(KEY,2)
	hive.hide()
	h._spawn_hit_burst_3d(hive.global_position+Vector3.UP,Color.GOLD,2,Color.ORANGE,16)
	SaveManager.give_item("dark_jar",true)
	SaveManager.give_item("wax",true)
	h._toast("Hũ Mật Đen + Mảnh Sáp Sạch • Về gặp Orin")

func relocate():
	orin.position=Vector3(3,0,3)
	smoker.hide()

func tick(dt):
	tick_honey(dt)
	var s=q.get_ref().st(KEY)
	var t:float=h._time_acc
	smoker.rotation.z=.28*sin(17*t) if s<2 else 0
	for i in swarm.size():
		var bee=swarm[i]
		bee.visible=s<2 and (s==1 or i<6)
		if not bee.visible: continue
		var p=HOME
		if s==1:
			var u=fposmod(i*.172+t*.055,1.0)
			if i>=61:
				p=OAK+Vector3(0,0,.75)
			elif i>=29:
				var at=fposmod((i-29)/32.0+t*.038,1.0)*(flight.size()-1)
				var point=flight[int(at)].lerp(flight[int(at)+1],at-int(at))
				p=Vector3(point.x,0,point.y)
			elif i>=5:
				var path=[HOME,Vector3(25,0,19),Vector3(13,0,12),Vector3(0,0,9),Vector3(0,0,0),Vector3(-12,0,0),Vector3(-24,0,0)]
				p=path[int(u*6)].lerp(path[int(u*6)+1],fposmod(u*6,1))
		bee.position=p+Vector3(.7*cos(t*4+i),1.45+.34*sin(t*7+i),.52*sin(t*3+i))
		bee.scale.y=.83+.26*sin(33*t+i)

func reduce_hp():
	normal_hp=h._p_max_hp
	h._p_max_hp=normal_hp*.9
	h._p_hp=minf(h._p_hp,h._p_max_hp)

func drink():
	var side=q.get_ref()
	if remaining>0 or side.st("honey")<1: return
	side.set_st("honey",side.st("honey")-1)
	remaining=5
	SaveManager.s("ch01_side/honey_time",remaining)
	reduce_hp()
	h._toast("Mật Đen • −10% HP tối đa trong 5 giây")

func tick_honey(dt):
	if remaining<=0: return
	var step=minf(dt,remaining)
	h._p_st=minf(h._p_max_st,h._p_st+h._p_max_st*.12*step)
	remaining-=step
	SaveManager.s("ch01_side/honey_time",remaining)
	if remaining<=0: h._p_max_hp=normal_hp

func talk():
	var side=q.get_ref()
	h._face_each_other("beekeeper")
	match side.st(KEY):
		0:
			await h._say([["Orin","Cút ra chỗ khác đi, nhóc. Lũ ong của ta đang phát điên lên rồi. Ngươi không muốn mặt sưng vù lên như quả bí ngô đâu."]])
			var n:int=await side._choose(["Tò mò • Tại sao đàn ong lại hung dữ thế?","Thực tế • Tôi có thể giúp ông kiểm tra ngoài đó."])
			if n==0:
				await h._say([["Orin","Ngươi nhìn đi. Cả đời ta nuôi ong chưa bao giờ thấy mật đặc và hôi hám như thế này."],["Orin","Cứ mỗi khi hoàng hôn xuống, cả đàn lại bay tuốt ra ngoài vòm kết giới vàng, hướng về gốc cây sồi mục sâu trong Rừng Dawnlight."],["Orin","Thứ gì ở ngoài đó đang đầu độc chúng."]])
			else:
				await h._say([["Orin","Gan lắm. Nếu ngươi không ngại vài vết đốt thì cứ lần theo đường bay của chúng mà ra rìa rừng."],["Orin","Phá hủy cái ổ bệnh hoạn đó giúp ta... trước khi lũ ong tràn ngược vào cắn chết cả làng."]])
			side.set_st(KEY,1)
			spawn()
			h._toast("Mật Đen • Theo đàn ong qua cổng Tây")
		1:
			await h._say([["Orin","Qua cổng Tây rồi băng qua cầu. Từ ngã tư trong rừng, đi về phía Rừng Thiêng. Đàn ong sẽ rẽ lên phía bắc, chỗ gốc sồi mục. Cẩn thận cái ngòi của ong chúa đấy."]])
		2:
			await h._say([["Orin","Về rồi à? Lạ thật... tiếng vo ve quanh chòi ta bỗng nhiên im bặt. Ngươi tìm thấy gì ngoài đó?"]])
			var n:int=await side._choose(["Đốt tổ ong nhiễm bệnh","Đưa Orin xem Hũ Mật Đen","Khuyên Orin dọn vào làng"])
			var kael=["Tôi đã thiêu rụi cái tổ đó rồi. Thứ mật đen ấy không dùng được đâu.","Tôi thu được một ít mật đen này. Có vẻ nó chứa thứ năng lượng rất lạ.","Rừng Dawnlight đang biến đổi rồi. Ông nên dọn chòi vào sâu bên trong kết giới đi."]
			var answer=["Đúng rồi... tiếc thì tiếc, nhưng giữ lại thứ đó chỉ tổ rước họa vào thân. Cảm ơn ngươi.","Ngươi định giữ thứ quái quỷ đó à? Thôi tùy ngươi... ta không dám chạm vào đâu. Cứ cầm lấy 3 lọ này đi, nhưng uống vào đừng có trách ta.","Chà, chắc ta cũng chẳng bám trụ nổi ở đây lâu nữa. Cầm lấy cái này đi, coi như lời cảm ơn của một lão già bướng bỉnh."]
			if n==1: orin.position.z-=.38
			await h._say([["Kael",kael[n]],["Orin",answer[n]]])
			reward(n)
		3:
			if side.sq(KEY)=="MOVE" and int(SaveManager.g("kael_status/current_chapter",1))>=2:
				await h._say([["Kael","Ông nghe tin gì về lính tuần tra không?"],["Orin","Nghe bảo họ chặn cả xe chở mật trước cổng Dawnlight. Cứ men bìa rừng về tây nam. Dân chài vẫn dùng lối ấy để lên đây đổi muối lấy sáp."]])
			else:
				await h._say([["Orin","Khi nào hoa nở lại, ta sẽ để dành cho ngươi hũ mật đầu mùa."]])
	h._sync_hud()

func reward(n:int):
	var side=q.get_ref()
	if side.st(KEY)!=2 or not SaveManager.has_item("dark_jar"): return
	side.set_st(KEY,3)
	side.set_sq(KEY,["BURN","KEEP","MOVE"][n])
	SaveManager.take_item("dark_jar")
	match n:
		0:
			SaveManager.add_gold(15)
			side.set_st("medium",side.st("medium")+2)
			h._toast("Kháng Độc +5% • 2 Bình Máu vừa [4] • 15 vàng")
		1:
			side.set_st("honey",side.st("honey")+3)
			SaveManager.add_rot(1)
			h._toast("3 Lọ Mật Đen [3] • Mục rữa +1")
		2:
			side.set_st("honey",side.st("honey")+1)
			SaveManager.give_item("raw_cloak",true)
			relocate()
			h._toast("Áo Choàng Da Thô • 1 Lọ Mật Đen [3]")
