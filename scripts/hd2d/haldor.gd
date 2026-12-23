extends RefCounted
const B=preload("res://scripts/hd2d/ch1_builders.gd")
const W=preload("res://scripts/hd2d/woods_big.gd")
const Fishing=preload("res://scripts/hd2d/fishing.gd")
const POINTS=[Vector3(-10.6,0,21),Vector3(-14,0,20.5),Vector3(-17.5,0,21)]
const KEY="sq06"
var h
var q
var pieces=[]
var hook
var held_plate
var rod
var outlet:MeshInstance3D
var fishing=Fishing.new()

func mat(s):
	var m=StandardMaterial3D.new()
	m.albedo_color=Color(s)
	return m

func build(side):
	h=side.h
	q=weakref(side)
	h.add_child(fishing)
	if side.sq(KEY)=="SHARE": h._p_max_hp=115
	var village=h._zone_roots.village
	var npc=h._spawn_npc_in("village","haldor","Haldor • Lão ngư","oldman2",Vector3(-7,0,21),0)
	npc.get_child(0).scale.y=.81
	npc.get_child(0).position.y=.22
	var rock=mat("646661")
	var wood=mat("835438")
	var silver=mat("e2ece4")
	B.add_cyl(npc,Vector3(0,.26,0),.53,.75,.58,rock,7)
	rod=B.add_cyl(npc,Vector3(.83,1,.22),.016,.047,2.8,wood)
	rod.rotation.z=-.56
	B.add_cyl(npc,Vector3(1.57,1.15,.22),.005,.005,1.97,silver)
	hook=B.add_cyl(npc,Vector3(-.18,.8,.37),.026,.026,.24,silver)
	B.add_box(hook,Vector3(.055,-.12,0),Vector3(.14,.034,.04),silver,false)
	B.add_box(hook,Vector3(.11,-.085,0),Vector3(.03,.09,.04),silver,false)
	var palm=B.add_box(npc,Vector3(.12,.79,.4),Vector3(.17,.13,.085),mat("b77c56"),false)
	for i in 3:
		B.add_box(palm,Vector3(-.06+i*.06,.084,.044),Vector3(.042,.112,.056),mat("dbab82"),false)
	B.add_box(palm,Vector3(-.099,.012,.05),Vector3(.055,.114,.06),mat("dbab82"),false).rotation.z=.68
	B.add_box(palm,Vector3(-.04,.116,-.023),Vector3(.31,.076,.105),rock,false)
	var path=W.smooth([Vector2(-28,21),Vector2(-21,23),Vector2(-17,23.2),Vector2(-14,22.8),Vector2(-8,23.5),Vector2(-8,28),Vector2(-9,32),Vector2(-11.8,35),Vector2(-12.6,38.6),Vector2(-13.2,42.0)],.45)
	var water=ShaderMaterial.new()
	water.shader=preload("res://shaders/stream_water.gdshader")
	# The mesh vertices already use village coordinates. Its origin is the
	# raised square, so never lift the whole ribbon by the origin's shelf.
	water.set_shader_parameter("edge_foam",.17)
	water.set_shader_parameter("alpha_mid",.98)
	var stream=W.ribbon(path,3.05,-.24,water)
	stream.name="HaldorStream"
	stream.set_meta("vroad",true)
	village.add_child(stream)
	_channel(village,path)
	for i in range(1,path.size(),3):
		var p=path[i]
		var v=(path[i]-path[i-1]).normalized().orthogonal()*(1.38 if i%2 else -1.38)
		B.add_cyl(village,Vector3(p.x+v.x,.1,p.y+v.y),.13,.26,.15+.12*sin(i),rock,6)
	var pool=MeshInstance3D.new()
	pool.mesh=PlaneMesh.new()
	pool.mesh.size=Vector2(8,6)
	pool.position=Vector3(-8,-.215,28)
	var lake=ShaderMaterial.new()
	lake.shader=preload("res://shaders/dawn_pool.gdshader")
	lake.set_shader_parameter("blossom",preload("res://assets/hd2d/octo/dawn_cherry.png"))
	pool.set_meta("vroad",true)
	pool.material_override=lake
	village.add_child(pool)
	# Rounded spring and a widening pool at the chapter seam.
	for site in [Vector3(-28,-.215,21),Vector3(-13.2,-.215,42.05)]:
		var basin=pool.duplicate()
		basin.mesh=PlaneMesh.new()
		basin.mesh.size=Vector2(5.4,4.1) if site.x< -20 else Vector2(6.3,4.7)
		basin.position=site
		basin.set_meta("vroad",true)
		village.add_child(basin)
		for i in 16:
			var ang=TAU*i/16
			if (site.x< -20 and cos(ang)>.56) or (site.x> -20 and absf(sin(ang))>.55): continue
			var edge=site+Vector3(cos(ang)*basin.mesh.size.x*.49,0,sin(ang)*basin.mesh.size.y*.49)
			B.add_cyl(village,edge,.39,.26,.26+.14*sin(i),rock,6)
	# Spring emerging between mossy stones on the west bank.
	var moss=B.make_mat("res://assets/hd2d/octo/terrace_side.png",Vector3.ONE,.95,Color("8d9b83"))
	var spring=Node3D.new()
	spring.name="WestSpring"
	spring.set_meta("vroad",true)
	village.add_child(spring)
	for b in [[-28.7,18.7,1.05,1.42],[-30.1,19.5,.83,1.18],[-27.05,18.9,.6,.84],[-29.5,20.6,.42,.59],[-28.25,18.44,1.24,1.02]]:
		B.add_cyl(spring,Vector3(b[0],b[2]-.15,b[1]),b[3]*.69,b[3],b[2]*2,moss,8,true)
	var sheet=water.duplicate()
	sheet.set_shader_parameter("speed",2.25)
	sheet.set_shader_parameter("edge_foam",.58)
	sheet.set_shader_parameter("shallow",Color("c2efeb"))
	var cascade=W.ribbon(PackedVector2Array([Vector2(-28.45,19.34),Vector2(-28.44,19.81),Vector2(-28.4,20.15),Vector2(-28.34,20.46),Vector2(-28.3,20.85)]),.96,0,sheet)
	var flow=cascade.mesh.surface_get_arrays(0)
	var stones:PackedVector3Array=flow[Mesh.ARRAY_VERTEX]
	for i in stones.size():
		stones[i].y=1.96*(1.-smoothstep(19.38,20.57,stones[i].z))-.24
	flow[Mesh.ARRAY_VERTEX]=stones
	cascade.mesh=ArrayMesh.new()
	cascade.mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,flow)
	spring.add_child(cascade)
	# Sink the end below the moving river surface. Keep the upland part level.
	var fall=W.smooth([Vector2(-13.2,42),Vector2(-13.1,43.35),Vector2(-12.6,44.5),Vector2(-11.5,46.2)],.2)
	outlet=W.ribbon(fall,3.25,-.21,water)
	var arrays=outlet.mesh.surface_get_arrays(0)
	var vertices:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
	for i in vertices.size():
		vertices[i].y-=.81*smoothstep(43.22,45.45,vertices[i].z)
	arrays[Mesh.ARRAY_VERTEX]=vertices
	outlet.mesh=ArrayMesh.new()
	outlet.mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	outlet.set_meta("vroad",true)
	outlet.visible=false
	village.add_child(outlet)
	# Deck spans both banks, with the fishing platform on its south end.
	for i in 4:
		B.add_box(village,Vector3(-10,.16,21.04+i*.59),Vector3(1.6,.14,.55),wood,false)
	for i in 6:
		B.add_box(village,Vector3(-10,.16,23.4+i*.59),Vector3(1.6,.14,.55),wood,false)
	for row in [["village",Vector3(-10,0,25.1),0],["well",Vector3(18,0,.5),1]]:
		var p=row[1]
		h._add_interactable(row[0],"sq_fish%d"%row[2],"Câu cá • "+Fishing.WATER[row[2]],p,2.15)
		var post=B.add_cyl(h._zone_roots[row[0]],p+Vector3(.78,.52,0),.055,.085,1.1,wood)
		B.add_box(post,Vector3(0,.5,0),Vector3(.76,.36,.09),wood,false)
		B.add_cyl(post,Vector3(0,.5,.06),.1,.1,.32,silver).rotation.z=PI/2
		B.add_cyl(post,Vector3(.21,.5,.06),.13,0,.14,silver,4).rotation.z=-PI/2
	for i in 3:
		var piece=Node3D.new()
		village.add_child(piece)
		piece.position=POINTS[i]
		pieces.append(piece)
		B.add_box(piece,Vector3(0,.17,0),Vector3(.69,.42,.14),mat("914324"),false)
		for signum in [-1,1]:
			B.add_box(piece,Vector3(.09*signum,.2,.086),Vector3(.06,.27,.04),silver,false).rotation.z=-signum*.68
		var star=Label3D.new()
		star.text="✦"
		star.font_size=52
		star.modulate=Color("ffd570")
		star.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		star.no_depth_test=true
		piece.add_child(star)
		h._add_interactable("village","sq_plate%d"%i,"Nhặt giáp • Huy hiệu lạ",POINTS[i],1.85)
	held_plate=pieces[0].duplicate()
	npc.add_child(held_plate)
	held_plate.get_child(3).hide()
	held_plate.position=Vector3(0,.82,.48)
	held_plate.scale=Vector3.ONE*.79
	held_plate.hide()
	update_pieces()
	if side.st(KEY)==2: ambush(side.st("last_plate"))

func tick():
	if h._cur_zone!="village": return
	var t:float=h._time_acc
	hook.position.x=-.18+.1*sin(t*11)
	hook.rotation.z=.22*cos(t*11)
	for i in 3:
		if pieces[i].visible: pieces[i].get_child(3).position.y=.87+.14*sin(4*t+i)

func update_pieces():
	var side=q.get_ref()
	for i in 3:
		pieces[i].visible=side.st(KEY)==1 and (side.st("plates") & (1<<i))==0

func collect(i):
	var side=q.get_ref()
	if not pieces[i].visible: return
	var bits=side.st("plates") | (1<<i)
	side.set_st("plates",bits)
	SaveManager.give_item("rust%d"%i,true)
	update_pieces()
	h._play_sfx("clang",-8,1.4)
	h._toast("Giáp sắt cũ • %d / 3"%int((bits&1)+((bits>>1)&1)+(bits>>2)))
	if bits==7:
		side.set_st("last_plate",i)
		side.set_st(KEY,2)
		ambush(i)

func ambush(i):
	var crab=q.get_ref()._spawn_enemy("village","river_crab",{"display_name":"Sinh Vật Rìa Suối","max_hp":104.0,"dmg":12.0,"speed":3.8,"gold_drop":0,"sheet_path":"","bounds":Rect2(-19,15,15,10)},POINTS[i]+Vector3(0,0,1.32))
	var img=Image.create(25,14,false,Image.FORMAT_RGBA8)
	var rows=["..v..v.............v..v..",".vpb.v.............v.bpv.","vppbbv.............vbbppv","vpppbv..r.......r..vbpppv",".vbbv..bvbbbbbbbvb..vbbv.","..bb..bbvpppppppvbb..bb..","...bbbvvppvvvvvppvvbbb...",".....bvvrwvvvvvwrvvb.....","..bbbbvvrrvvvvvrrvvbbbb..",".bb..bbvvvvvvvvvvvbb..bb.","bb.bbb.bbbpppppbbb.bbb.bb","..bb..bb.bbbbbbb.bb..bb..",".bb..bb...........bb..bb.","....bb.............bb...."]
	var colors={"v":"463364","p":"9460bc","b":"181329","r":"ff3941","w":"fff4c5"}
	for y in rows.size():
		for x in rows[y].length():
			if colors.has(rows[y][x]): img.set_pixel(x,y,Color(colors[rows[y][x]]))
	crab._spr.texture=ImageTexture.create_from_image(img)
	crab._spr.pixel_size=.092
	crab._spr.offset=Vector2(0,7)
	crab._spr.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	h._spawn_hit_burst_3d(crab.global_position+Vector3.UP*.3,Color.AQUA,2,Color.WHITE,14)
	crab.died.connect(defeat)

func defeat():
	var side=q.get_ref()
	if side.st(KEY)!=2: return
	side.set_st(KEY,3)
	SaveManager.give_item("black_scale",true)
	h._toast("Mảnh Vảy Đen • Trở lại gặp Haldor")

func talk():
	var side=q.get_ref()
	h._face_each_other("haldor")
	match side.st(KEY):
		0:
			await h._say([["Haldor","Sống ở biển cả đời, về già tưởng được yên thân bên con suối nhỏ này... vậy mà ngay cả cá ở đây cũng bỏ đi hết rồi."],["Kael","Chuyện gì đã xảy ra với dòng suối vậy?"],["Haldor","Nhìn dòng nước chảy xuôi ra hướng Bến Cảng kia đi. Sáng nay ta vớt được toàn mảnh giáp sắt rỉ sét trôi dạt vào bờ."],["Haldor","Không biết ngoài biển hay trên thượng nguồn đang có chuyện gì... Ngươi trẻ khỏe, ra đoạn suối phía Tây kiểm tra giúp ta xem. Coi chừng thứ gì đó đang ẩn dưới đáy nước."]])
			side.set_st(KEY,1)
			update_pieces()
			h._toast("Dấu Sắt Bên Suối • Tìm 3 mảnh giáp phía Tây")
		1,2:
			await h._say([["Haldor","Men theo bờ bên này, về phía Tây. Nhớ để mắt tới những chỗ nước sủi bọt."]])
		3:
			hook.hide()
			held_plate.show()
			var turn=h.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
			turn.tween_property(held_plate,"rotation:y",TAU,1.8)
			await h._say([["Haldor","Chết tiệt... đây không phải giáp của lính làng Peacehaven. Kiểu rèn này là của đội tuần tra tuyến Bến Cảng..."],["Haldor","Mà chúng ta lại tìm thấy chúng ngay ở con suối nối thẳng từ ngoài đó về."]])
			held_plate.hide()
			hook.show()
			var n=await side._choose(["Cho Haldor xem cả Mảnh Vảy Đen","Giấu chiếc vảy, chỉ kể chuyện con quái"])
			if n==0:
				await h._say([["Kael","Không chỉ có giáp đâu, tôi còn đánh bắt được thứ này dưới suối."],["Haldor","Quả nhiên... thứ bóng tối ngoài biển đang lan ngược vào đất liền rồi. Ta không còn trẻ để cầm gươm nữa, nhưng ta biết cách sống sót."],["Haldor","Cầm lấy thứ này đi, khi nào ra tới Bến Cảng, chắc chắn ngươi sẽ cần nó."],["Haldor","Đừng vào trấn. Ngay trước cổng Dawnlight, rẽ xuống bờ suối rồi men theo rừng về tây nam. Qua cầu là tới cảng. Hải đăng ở phía tây bến."]])
			else:
				await h._say([["Kael","Chỉ là một con quái sông hoang thôi, tôi xử lý rồi. Chắc đám lính đánh rơi đồ khi đi tuần."],["Haldor","Ngươi không giỏi nói dối đâu, nhóc ạ. Nhưng thôi, ta cũng chẳng ép. Ít nhất ngươi đã dọn sạch dòng suối giúp ta. Cầm ít tiền đi đường này."]])
			await h._say([["Haldor","Lưỡi câu này ta vừa mài xong. Thử ở cầu gỗ sau lưng ta đi. Có cá thì đem về đây, ta mua."]])
			reward(n)
		4:
			var price=fish_price()
			if price>0:
				if await side._choose(["Bán cả giỏ cá • %d vàng"%price,"Giữ cá"])==0: sell()
			else:
				await h._say([["Haldor","Thử ao sau lưng ta, hồ anh đào phía đông giếng cổ hoặc cầu tàu ngoài biển. Đợi phao chìm rồi hẵng giật nhé."]])
	h._sync_hud()

func reward(n):
	var side=q.get_ref()
	if side.st(KEY)!=3 or not SaveManager.has_item("black_scale"): return
	side.set_st(KEY,4)
	side.set_sq(KEY,"SHARE" if n==0 else "HIDE")
	for i in 3: SaveManager.take_item("rust%d"%i)
	SaveManager.give_item("steel_hook",true)
	if n==0:
		SaveManager.take_item("black_scale")
		SaveManager.give_item("survival",true)
		if side.apiary.remaining>0:
			side.apiary.normal_hp+=15
			h._p_max_hp=side.apiary.normal_hp*.9
		else: h._p_max_hp+=15
		h._p_hp=minf(h._p_hp+15,h._p_max_hp)
	else: SaveManager.add_gold(35)
	h._toast(("Bí Kíp Sinh Tồn • +15 HP tối đa" if n==0 else "+35 vàng")+" • Mở câu cá")

func fish_price():
	var total=0
	for i in Fishing.FISH.size(): total+=q.get_ref().st("fish%d"%i)*Fishing.VALUE[i]
	return total

func sell():
	var total=fish_price()
	for i in Fishing.FISH.size(): q.get_ref().set_st("fish%d"%i,0)
	SaveManager.add_gold(total)
	h._toast("Bán cá • +%d vàng"%total)

# One signed distance field drives both the recessed bed and the walkable banks.
func _channel(village:Node3D,path:PackedVector2Array)->void:
	var floor_mesh:=SurfaceTool.new()
	floor_mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
	var body:=StaticBody3D.new()
	body.name="CreekBanks"
	body.set_meta("vroad",true)
	village.add_child(body)
	var stride:=121
	for row in 102:
		var run:=-1
		for col in stride:
			var p:=Vector2(-32+col*.25,18+row*.25)
			var d:float=W.dist_to_line(p,path)-1.29
			for pool in [Vector4(-8,28,3.82,2.85),Vector4(-28,21,2.55,1.92),Vector4(-13.2,42.05,3,2.2)]:
				d=minf(d,(((p-Vector2(pool.x,pool.y))/Vector2(pool.z,pool.w)).length()-1.)*pool.w)
			var depth:float=1.-smoothstep(-.45,.45,d)
			floor_mesh.set_uv(p)
			floor_mesh.set_normal(Vector3.UP)
			floor_mesh.set_color(Color.WHITE.lerp(Color("897660"),smoothstep(.0,.42,depth)))
			floor_mesh.add_vertex(Vector3(p.x,-.51*depth,p.y))
			if row>0 and col>0:
				var a:=row*stride+col
				for k in [a-stride-1,a-stride,a,a-stride-1,a,a-1]: floor_mesh.add_index(k)
			var plank:=absf(p.x+10)<.87 and p.y<26.62
			var wet:=d< -.2 and not plank
			if wet and run<0: run=col
			if not wet and run>=0:
				W._blocker_shape(body,Vector2(-32+(run+col-1)*.125,p.y),Vector3((col-run)*.25,2,.25),0)
				run=-1
	var mesh:=MeshInstance3D.new()
	mesh.mesh=floor_mesh.commit()
	mesh.set_meta("vroad",true)
	var ground:=ShaderMaterial.new()
	ground.shader=preload("res://shaders/valley_floor.gdshader")
	ground.set_shader_parameter("grass",preload("res://assets/hd2d/octo/grass_top.png"))
	ground.set_shader_parameter("channel",true)
	mesh.material_override=ground
	village.add_child(mesh)
