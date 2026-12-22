extends Node3D
## MQ_02_BLIND_LIGHTHOUSE • south of Peacehaven, one continuous playable coast.
const Coast=preload("res://scripts/hd2d/south_coast.gd")
const Q="MQ_02_BLIND_LIGHTHOUSE"
const P=Coast.Atlas.P
const H=Coast.Atlas.H
const T=Coast.Atlas.T
const ROUTES=Coast.Atlas.PATHS
const SIDE=["SQ_02_01_SUNKEN_BELL","SQ_02_02_WHALE_OIL_FLAME","SQ_02_03_WRECK_OF_THE_DAWN","SQ_02_04_PROMISE_TO_THE_DEEP"]
const JOBS=[
	["Tide","Tìm la bàn dưới xác tàu ở cuối cầu phía nam.","Nhật ký thú nhận Tide đã đẩy sáu thủy thủ xuống biển để thoát thân.","Công bố nhật ký","Giữ kín bí mật","EXPOSED_CAPTAIN","COVERED_CAPTAIN","item_silver_hook","item_west_treasure_map",220],
	["Hanna","Lấy dầu trong kho dưới bậc thang hải đăng.","Vex thú nhận dầu được nấu từ xác bệnh nhân. Khói của nó gây mù.","Phá thùng dầu","Giao dầu cho Hanna","DESTROYED_TAINTED_OIL","DELIVERED_TO_HANNA","item_old_bronze_lantern","",160],
	["Doran","Tìm sổ hạm đội ở cửa hang, cuối cầu phía đông.","Tờ lệnh trong hộp chì cho thấy Doran tráo thuốc giải lấy chỗ chở vàng.","Giao sổ cho Bram","Đòi tiền bịt miệng","RETURNED_MANIFEST_PUBLIC","BLACKMAILED_DORAN","item_flagship_broken_sword","item_anti_rot_ring",300],
	["Lena","Tìm dây chuyền san hô ở mỏm đá phía nam chân tháp.","Bên dây chuyền có tờ biên nhận. Aldous lấy tiền làm lễ rồi đem đánh bạc.","Đòi lại 100 vàng","Buộc Aldous làm lễ","TOLD_TRUTH_TO_LENA","KEPT_ILLUSION","","item_fisher_charm",0]]
var MARKS={
	"Câu cá biển":Vector2(-14,32.2),
	"Peacehaven":Vector2(0,0),"Tuần tra":Vector2(13.6,5),"Bram":Vector2(-15.7,35.2),
	"Orin":Vector2(-34.5,37.13),"Hồ sơ":Vector2(-36.7,37.15),
	"Tide":Vector2(-14.87,39.5),"Hanna":Vector2(-9.1,34.55),"Doran":Vector2(-5.9,36.3),"Lena":Vector2(-22.7,35.04),
	"Xác tàu":Vector2(-20.4,45),"Kho dầu":Vector2(-28.45,35.15),"Hang biển":Vector2(-5,27.5),"San hô":Vector2(-32.7,38.1)}
const FINDS=["Xác tàu","Kho dầu","Hang biển","San hô"]
var coast:=Coast.new()
var cam:=Camera3D.new()
var hero:Sprite3D
var people: Array=[]
var host
var pos:=Vector2(0,Coast.NORTH)
var on_road:=false
var face:=0
var elapsed:=0.0
var waypoint:=1
var demo:=false
var hud:=CanvasLayer.new()
var strip:Panel
var hint:Label
var task:Label
var place:Label
var dialog:Panel
var speaker:Label
var words:Label
var actions:Label
var map:TextureRect
var map_num:=0
var last_region:=""
var lines:Array=[]
var options:Array=[]
var chosen:=0
var finish:=Callable()
var near:=""
var arrow:Polygon2D
var snd:=AudioStreamPlayer.new()
var wraith:Sprite3D
var goal:Vector2
var focus:Vector3
var target:String
var ambience:=AudioStreamPlayer.new()
var ritual:=false
var closeup:=0.0
var locked:=false

func offset_for(id:String)->Vector2:
	if id in ["guard","guard2","elder_f","Tuần tra"]: return P
	if id in ["Orin","orin","Hồ sơ","San hô","Kho dầu"]: return T
	return H

func _ready() -> void:
	print("SOUTH boot")
	for key in MARKS:
		MARKS[key]+=offset_for(key)

	demo=SaveManager.flag("south_demo")==true
	SaveManager.s("kael_status/current_chapter",2)
	if SaveManager.quest(Q)=="LOCKED": SaveManager.set_quest(Q,"ACTIVE")
	var saved=SaveManager.g("hd2d/south",[])
	if saved is Array and saved.size()>=3:
		pos=Vector2(saved[0],saved[1])
		if saved.size()==3 and pos.y> -118:
			if pos.y>=24: pos+=T if pos.x< -28 else H
			elif pos.y>=0: pos=P+Vector2(8,5)
			else: pos=Vector2(10,-122)
		waypoint=clampi(int(saved[2]),1,12)
	elif SaveManager.stage(Q)>0:
		pos=H+Vector2(-14,36)
		waypoint=10
	print("SOUTH coast")
	add_child(coast)
	coast.make()
	# A pre-1.54 save may be on the old strip of wood outside the bridge rails.
	if saved is Array and saved.size()>=3:
		pos=restore_bank(pos)
	print("SOUTH camera")
	coast.cart.visible=waypoint<3
	coast.flame.visible=SaveManager.flag("mq02_outcome")=="BURNED_OWN_ARM_FUEL"
	add_child(cam)
	cam.current=true
	cam.fov=36
	hero=actor("kael",pos)
	wraith=actor("ghost",T+Vector2(-35,36.5))
	wraith.modulate=Color("83daff")
	wraith.hide()
	for row in [["guard",13.63,4.0],["guard2",13.63,6.1],["elder_f",10.15,6.74],["bram",-15.7,35.2],["tide",-14.87,39.5],["hanna",-9.1,34.55],["doran",-5.9,36.3],["lena",-22.7,35.04],["orin",-34.5,37.13],["boy",-19.5,35.1],["merchant",-8,36.95]]:
		people.append(actor(row[0],offset_for(row[0])+Vector2(row[1],row[2])))
	coast.block(coast.xyz(T)+Vector3(-36.7,2.55,37.15),Vector3(.8,.8,.75),"dfbd89","crate_wood")
	coast.drum(coast.xyz(T)+Vector3(-28.45,.5,35.15),.38,.38,1,"94e5ed","barrel_wood")
	coast.drum(coast.xyz(T)+Vector3(-32.7,2.15,38.1),.24,.09,.44,"96efff")
	add_child(snd)
	var amb:=ambience
	add_child(amb)
	amb.stream=load("res://assets/audio/nature-soundscape.ogg")
	amb.volume_db=-17
	amb.finished.connect(amb.play)
	if DisplayServer.get_name()!="headless": amb.play()
	print("SOUTH UI")
	build_ui()
	focus=coast.xyz(pos,coast.deck(pos)+.82)
	update_view(0)
	refresh()
	hud.layer=42
	if host!=null:
		hero.hide()
		standby()
	print("HD2D SOUTH 1.54 READY demo=",demo)

func _exit_tree() -> void:
	snd.stop()
	ambience.stop()


func actor(id:String,p:Vector2) -> Sprite3D:
	var a:=Sprite3D.new()
	a.texture=load("res://assets/anim8/"+id+".png")
	a.hframes=12
	a.vframes=16
	a.pixel_size={"elder_f":.031,"guard":.033,"guard2":.034,"ghost":.042}.get(id,.035)
	a.shaded=id!="ghost"
	a.texture_filter=BaseMaterial3D.TEXTURE_FILTER_NEAREST
	a.alpha_cut=SpriteBase3D.ALPHA_CUT_DISCARD
	a.offset=Vector2(0,29 if id=="elder_f" else (28 if id.begins_with("guard") else 27))
	a.position=coast.xyz(p,coast.deck(p)+.08)
	add_child(a)
	var shadow:=coast.drum(Vector3.ZERO,.34,.34,.016,"423325","",10,a)
	shadow.scale.z=.61
	shadow.position.y=-.015
	return a

func panel(x:int,y:int,w:int,h:int) -> Panel:
	var n:=Panel.new()
	var style:=StyleBoxFlat.new()
	style.bg_color=Color("101b23ee")
	style.border_color=Color("bb9356")
	style.set_border_width_all(1)
	style.set_corner_radius_all(3)
	n.add_theme_stylebox_override("panel",style)
	n.position=Vector2(x,y)
	n.size=Vector2(w,h)
	hud.add_child(n)
	return n

func label(parent:Node,x:int,y:int,w:int,h:int,sz:int,c:String) -> Label:
	var l:=Label.new()
	l.position=Vector2(x,y)
	l.size=Vector2(w,h)
	l.add_theme_font_size_override("font_size",sz)
	l.add_theme_color_override("font_color",Color(c))
	l.add_theme_constant_override("outline_size",3)
	l.add_theme_color_override("font_outline_color",Color("101921"))
	parent.add_child(l)
	return l

func build_ui() -> void:
	add_child(hud)
	strip=panel(9,8,315,41)
	place=label(strip,10,3,300,15,10,"ffce7e")
	task=label(strip,10,18,300,19,12,"fff5d3")
	var tag:=label(hud,332,11,139,17,10,"ffe4ac")
	tag.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	tag.text="CH. 02    /    1.54"
	strip.visible=host==null
	tag.visible=host==null
	hint=label(hud,0,244,480,19,11,"ffe6ac")
	hint.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	hint.visible=host==null
	arrow=Polygon2D.new()
	arrow.polygon=PackedVector2Array([Vector2(8,0),Vector2(-5,-5),Vector2(-2,0),Vector2(-5,5)])
	arrow.color=Color("ffd468")
	hud.add_child(arrow)
	dialog=panel(15,155,450,106)
	speaker=label(dialog,14,6,420,18,12,"ffca77")
	words=label(dialog,14,28,422,53,13,"fff6db")
	words.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	actions=label(dialog,14,80,422,21,11,"ffda90")
	actions.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	dialog.hide()
	map=TextureRect.new()
	map.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	map.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	map.size=Vector2(480,270)
	map.texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR
	hud.add_child(map)
	map.hide()
	var tip:=label(map,0,249,480,18,11,"ffffff")
	tip.text="M  •  Đổi bản đồ      /      Esc  •  Đóng"
	tip.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER

func talk(text:Array, choices:Array=[],cb:=Callable()) -> void:
	lines=text.duplicate()
	finish=cb
	options=choices
	chosen=0
	dialog.show()
	hint.hide()
	arrow.hide()
	show_line()

func show_line() -> void:
	speaker.text=lines[0][0]
	words.text=lines[0][1]
	actions.text="F  /  Enter    •    Tiếp tục"
	if lines.size()==1 and options.size()>0:
		actions.text="◀   "+str(chosen+1)+" / "+str(options.size())+"   "+str(options[chosen])+"   ▶       F  •  Chọn"
	if MobilePad.active: actions.text=actions.text.replace("F  /  Enter    •    Tiếp tục","Chạm Tiếp").replace("F  •  Chọn","Chọn")

func advance() -> void:
	lines.pop_front()
	if lines.size()>0:
		show_line()
		return
	dialog.hide()
	hint.visible=host==null
	var cb:=finish
	finish=Callable()
	if cb.is_valid(): cb.call(chosen)
	refresh()

func _input(e:InputEvent) -> void:
	if locked or get_tree().paused: return
	var click:bool=e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_LEFT
	if not click and not (e is InputEventKey and e.pressed and not e.echo): return
	var k:int=KEY_F if click else e.keycode
	if host!=null:
		if dialog.visible:
			get_viewport().set_input_as_handled()
		elif k in [KEY_ESCAPE,KEY_M,KEY_C]:
			# Let the common HUD handle Esc and M in the same input phase as Peacehaven.
			return
		elif k in [KEY_1,KEY_2,KEY_3,KEY_4]:
			host._side.use_item(k-KEY_1+1)
			get_viewport().set_input_as_handled()
			return
		elif k in [KEY_F,KEY_ENTER,KEY_SPACE]:
			get_viewport().set_input_as_handled()
	if host==null and (k==KEY_M or (map.visible and k==KEY_ESCAPE)):
		map_num=0 if k==KEY_ESCAPE else (map_num+1)%3
		map.visible=map_num>0
		if map.visible: map.texture=load("res://assets/ui/"+("peacehaven_south" if map_num==1 else "aethelgard")+".webp")
		return
	if map.visible: return
	if dialog.visible:
		if options.size()>0 and lines.size()==1:
			if k in [KEY_RIGHT,KEY_D,KEY_DOWN,KEY_LEFT,KEY_A,KEY_UP]:
				chosen=wrapi(chosen+(1 if k in [KEY_RIGHT,KEY_D,KEY_DOWN] else -1),0,options.size())
				show_line()
				return
			if k>=KEY_1 and k<KEY_1+options.size():
				chosen=k-KEY_1
				show_line()
				return
		if k in [KEY_F,KEY_ENTER,KEY_SPACE]: advance()
		return
	if k in [KEY_F,KEY_ENTER,KEY_SPACE] and near!="": use(near)
	elif k==KEY_C:
		var log_text:=""
		for i in 4:
			if SaveManager.stage(SIDE[i])==1: log_text+=JOBS[i][0]+"  ·  "+FINDS[i]+"    "
			if SaveManager.stage(SIDE[i])==2: log_text+="Về gặp "+JOBS[i][0]+"    "
		talk([["Nhật ký   /   "+str(SaveManager.gold())+" vàng",log_text if log_text!="" else "Gặp Tide, Hanna, Doran và Lena trên cầu cảng để nhận việc."]])

func standby() -> void:
	on_road=false
	hud.hide()
	ambience.stream_paused=true
	set_process(false)
	set_process_input(false)
	host._cam.make_current()
	coast.breeze(Vector2(0,Coast.NORTH),0)

func enter_road(at:Vector2) -> void:
	pos=Vector2(-23,-129.9) if at.x< -25 and at.x> -31 and absf(at.y+129.9)<2 else at
	on_road=true
	SaveManager.s("kael_status/current_chapter",2)
	host._hud.head_prompt.hide()
	host._player.position=Vector3(pos.x,coast.deck(pos)+.08,pos.y+host.SEAM)
	host._cam_target=host._compute_cam_desired()
	host._cam.position=host._cam_target+host._cam_offset
	host._cam.make_current()
	last_region=""
	host._player.velocity=Vector3.ZERO
	host._p_dash_t=0.0
	host._slash_t=0.0
	host._p_sitting=false
	set_process(true)
	set_process_input(true)
	hud.show()
	ambience.stream_paused=false
	focus=coast.xyz(pos,.85)
	refresh()
	update_view(0)
	host._sync_hud()

func cross_north(zone:="village") -> void:
	standby()
	host._hud.head_prompt.hide()
	host._player.position=Vector3(pos.x,.06,pos.y+host.SEAM)
	host._player.velocity=Vector3.ZERO
	host._enter_zone(zone,host._player.position-host.ZONE_OFFSETS[zone],true)
	host.menu_save_state()
	SaveManager.save_game()

func checkpoint() -> void:
	if demo: return
	if host!=null:
		host.menu_save_state()
	else:
		SaveManager.s("hd2d/south",[pos.x,pos.y,waypoint,150])
		SaveManager.s("hd2d/zone","south")
		SaveManager.s("hd2d/region",place.text)
	SaveManager.save_game()

func sound(name_:String) -> void:
	if DisplayServer.get_name()=="headless": return
	snd.stream=load("res://assets/audio/prologue_"+name_+".wav")
	snd.volume_db=-9
	snd.play()

func nearest() -> String:
	var closest:=""
	var dist:=2.34
	for key in MARKS:
		if key=="Câu cá biển" and not SaveManager.has_item("steel_hook"): continue
		if key=="Peacehaven": continue
		if key=="Hồ sơ" and SaveManager.stage(Q)<3: continue
		if key in FINDS and SaveManager.stage(SIDE[FINDS.find(key)])!=1: continue
		var d:=pos.distance_to(MARKS[key])
		if d<dist:
			dist=d
			closest=key
	return closest

func refresh() -> void:
	goal=approach()
	target=""
	var st:=SaveManager.stage(Q)
	if waypoint<3:
		task.text="Đi tới chốt trước cổng Trấn Dawnlight"
	elif waypoint<7:
		task.text="Theo lối mòn ven Rừng Dawnlight"
	elif st==0:
		task.text="Gặp Bram trên cầu cảng"
		if waypoint>=10: target="Bram"
	elif st<3:
		task.text="Qua cầu phía tây, tìm Orin ở hải đăng"
		if waypoint==12: target="Orin"
	elif st==3:
		task.text="Đọc hồ sơ trong rương bên trái Orin"
		target="Hồ sơ"
	else:
		task.text="Đã xong Chương 2   •   Đồi Windswept"
	if target!="": goal=MARKS[target]
	if target=="Orin": goal=T+Vector2(-34,36.5)
	if target=="Hồ sơ": goal=T+Vector2(-36.55,37)
	if target=="Bram": goal=H+Vector2(-14.95,36)
	print("SOUTH stage=",st," waypoint=",waypoint)

func patrol() -> void:
	sound("clang")
	var reply:="Chưa ai biết chuyện gì xảy ra dưới nhà thờ. Tạm thời cấm người từ Peacehaven vào trấn."
	match SaveManager.flag("mq01_outcome"):
		"DESTROYED_CRYSTAL": reply="Người chạy nạn nhận ra thẻ tên ngươi. Chính ngươi đã đập vỡ kết giới Peacehaven!"
		"SACRIFICED_SELF": reply="Đội trưởng, nhìn tay hắn kìa! Thứ đen ngòm đang nhỏ xuống đất…"
	talk([["Lính tuần tra",reply],["Đội trưởng","Dừng lại! Sau chuyện ở Peacehaven, chúng ta đã chặn đường trước cổng trấn. Không ai được qua, kể cả người đi Aurelia."],["Kael","Ta cần xuống biển. Có ai biết lối tới Bến Thuyền Gió không?"],["Người bán cá","Giúp ta nhấc càng xe lên đã… Đấy! Rẽ ngay trước rào này. Men bìa rừng về tây nam, qua cầu suối là tới làng chài."]],[],func(_n:int):
		coast.cart.visible=false
		waypoint=3
		SaveManager.set_flag("mq02_route","STOPPED")
		checkpoint())

func use(id:String) -> void:
	if id=="Câu cá biển" and host!=null:
		host._side.river.fishing.start(2)
		return
	match id:
		"Tuần tra":
			if waypoint<3: patrol()
			else: talk([["Đội trưởng","Cổng trấn vẫn đóng. Đường xuống biển ở phía sau ngươi."]])
		"Bram":
			if SaveManager.stage(Q)>0:
				talk([["Bram","Qua cây cầu gỗ phía tây là bậc thang lên tháp."]])
				return
			var intro:="Thuyền từ biển Tây chở toàn người bệnh. Sương độc đã tràn vào bến rồi."
			if SaveManager.flag("mq01_outcome")=="DESTROYED_CRYSTAL":
				intro="Hắn đấy! Kẻ đập vỡ kết giới Peacehaven! Đừng để hắn mang tai họa tới đây!"
			talk([["Người tị nạn",intro],["Bram","Ba đêm nay hải đăng không sáng. Bọn cướp biển chặn đường đến Aethelport. Chẳng ai dám nhổ neo."],["Bram","Cầm chìa khóa này. Qua cầu phía tây, tìm lão gác tháp mù Orin. Ngoài kia vẫn còn một chiếc tàu chưa về."]],[],func(_n:int):
				SaveManager.set_stage(Q,1)
				SaveManager.give_item("item_watchtower_gate_key",true)
				SaveManager.add_codex("ORAL_HARBOR_SUN_AND_TIDE")
				waypoint=10
				checkpoint())
		"Orin":
			if SaveManager.stage(Q)==0: talk([["Cổng đá","Cổng khóa. Trưởng bến Bram giữ chìa khóa."]])
			elif SaveManager.stage(Q)==1: meet_orin()
			else: talk([["Orin","Hãy mở chiếc rương bên trái ta. Có thứ về căn bệnh của ngươi trong đó."]])
		"Hồ sơ":
			if SaveManager.stage(Q)==3:
				SaveManager.give_item("item_plague_treatise",true)
				SaveManager.add_codex("RELIC_PLAGUE_TREATISE")
				SaveManager.set_stage(Q,4)
				SaveManager.set_quest(Q,"COMPLETED")
				checkpoint()
			talk([["Hồ sơ y thuật cổ","Lúa mì ở Đồi Windswept có thể kìm hãm sự ăn mòn Hư Không. Một nhánh lúa khô vẫn nằm giữa hai trang sách."],["Kết thúc Chương 2","Chốt trước Dawnlight vẫn đóng. Bạn có thể trở lại làng chài làm bốn nhiệm vụ phụ. Nhấn C để xem nhật ký."]])
		_:
			for i in 4:
				if id==JOBS[i][0] or id==FINDS[i]: side(i,id==FINDS[i])

func meet_orin() -> void:
	SaveManager.set_stage(Q,2)
	ritual=true
	sound("horn")
	talk([["Orin","Dầu quang năng cạn rồi. Từ khi hai vương quốc quên Lời Thề Sun & Tide, chẳng ai gửi đá sáng đến nữa."],["Bóng Ma Non","Đau quá… thả ta ra…"],["Kael","Lão dùng ống đồng khuếch đại tiếng thét của nó thành còi báo đá ngầm?"],["Orin","Ngươi nghe thấy con tàu kia không? Nếu nó im tiếng, cả tàu sẽ đâm vào đá. Hãy chọn đi."],["Con tàu tị nạn","Mảnh Hắc Thiết dưới tay áo nóng rực. Kael đặt tay lên sợi xích. Dùng ← → để chọn, nhấn F để xác nhận."]],["Giải thoát linh hồn","Giữ tiếng còi","Đốt dịch đen từ cánh tay"],resolve)

func resolve(n:int) -> void:
	SaveManager.set_flag("mq02_outcome",["FREED_WRAITH","KEPT_TORTURE_BEACON","BURNED_OWN_ARM_FUEL"][n])
	if n==0:
		SaveManager.add_axis("light_zeal",2)
		SaveManager.add_axis("chaos_index",2)
		sound("clang")
	elif n==1:
		SaveManager.add_axis("human_sacrifice",2)
		SaveManager.add_axis("void_corruption",2)
		sound("horn")
	else:
		SaveManager.add_axis("light_zeal",1)
		SaveManager.add_rot(15)
		coast.flame.visible=true
		sound("glitch")
	SaveManager.set_stage(Q,3)
	checkpoint()
	talk([["Hải đăng Bình Minh",["Xích vỡ. Tiếng còi tắt hẳn. Con tàu mắc vào bãi đá rồi chìm dưới màn sương.","Tiếng thét dẫn tàu tránh đá. Người tị nạn sống sót, mang theo dịch Hư Không lên bờ.","Ngọn lửa tím bùng lên. Linh hồn được giải thoát và con tàu cập bến. Vết thương trên tay Kael lan rộng."][n]],["Orin","Bên trái ta có rương hồ sơ y thuật. Tìm trong đó đi, trước khi cánh tay ngươi mục hết."]],[],func(_v:int): ritual=false)

func side(i:int,found:bool) -> void:
	var job:Array=JOBS[i]
	var key:String=SIDE[i]
	var st:=SaveManager.stage(key)
	if found and st==1:
		SaveManager.set_stage(key,2)
		checkpoint()
		talk([[FINDS[i],job[2]],["Nhật ký","Trở về gặp "+job[0]+"."]])
	elif st<=1:
		SaveManager.set_quest(key,"ACTIVE")
		SaveManager.set_stage(key,1)
		checkpoint()
		talk([[job[0],job[1]]])
	elif st==2:
		talk([[job[0],job[2]]],[job[3],job[4]],func(n:int):
			SaveManager.set_flag("sq02_0%d_outcome"%(i+1),job[5+n])
			var reward:String=job[7+n]
			var gold:int=job[9] if n==1 else (100 if i==3 else 0)
			if gold>0: SaveManager.add_gold(gold)
			if reward!="": SaveManager.give_item(reward,true)
			SaveManager.set_stage(key,3)
			SaveManager.set_quest(key,"COMPLETED")
			checkpoint()
			talk([["Đã hoàn thành",job[3+n]+"   •   "+str(SaveManager.ITEM_NAMES.get(reward,""))+("   +%d vàng"%gold if gold>0 else "")]]))
	else: talk([[job[0],"Chuyện đó đã khép lại rồi, Kael."]])

func restore_bank(at:Vector2)->Vector2:
	if walkable(at): return at
	for i in range(1,41):
		for n in 24:
			var check:=at+Vector2.RIGHT.rotated(n*TAU/24.)*(i*.25)
			if walkable(check) and walkable(check+Vector2(.18,0)) and walkable(check-Vector2(.18,0)):
				return check
	return at

func walkable(p:Vector2) -> bool:
	var world:=p+Vector2(0,170)
	if host!=null and world.y<46:
		for post in host.BUILDERS.SOUTH_POSTS:
			if world.distance_squared_to(Vector2(post.x,post.z))<.88: return false
		if world.x>=-25.7 and world.y<43.35 and host.at_south_meadow(world): return true
	if p.y< -117 and p.x> -170 and p.x<68:
		if p.x< -25.7: return false
		if p.y< -137: return absf(p.x)<2.2
	var gate:=p-P
	if gate.x>14.25 and gate.x<15.55 and absf(gate.y-5)<4: return false
	if gate.x>18.65 and gate.x<21.35 and absf(gate.y-4)<11.8: return false
	for tower_z in [1,9]:
		if gate.distance_squared_to(Vector2(19,tower_z))<6.76: return false
	if SaveManager.stage(Q)<4:
		if (p.x>52.8 and (p.x>62.75 or p.y> -119)) or p.y>63 or (p.x>14 and p.y> -68): return false
		if waypoint<3 and p.y> -78: return false
	var h:=p-H
	if h.y>=24.45 and h.y<29 and absf(h.x+14)<1.38: return true
	if h.y>=29 and h.x>=-35 and h.x<=6 and h.y<55:
		for r in [Rect2(-15.38,24.45,2.76,11.65),Rect2(-22.85,34,17.6,4),Rect2(-29.35,34.91,7.1,2.18),Rect2(-15.22,37.6,2.44,8.15),Rect2(-20.91,44.15,7.5,1.65),Rect2(-6.09,28.2,2.18,8.1)]:
			if r.has_point(h): return true
		return coast.atlas.sample(p).b8<225 and coast.atlas.can_walk(p)
	var tower:=p-T
	if tower.x< -28 and absf(tower.y-36)<9:
		if SaveManager.stage(Q)==0 and tower.x< -29: return false
		return Rect2(-37.5,34.85,10,2.7).has_point(tower) or Rect2(-37.5,36.6,5.1,1.65).has_point(tower)
	return coast.atlas.can_walk(p)

func approach(from_point:Vector2=pos) -> Vector2:
	var index:=0 if waypoint<3 else (1 if SaveManager.stage(Q)==0 else 2)
	var line=ROUTES[index]
	var best:=INF
	var at:=0
	for i in line.size():
		var d:=from_point.distance_squared_to(line[i])
		if d<best:
			best=d
			at=i
	while at+1<line.size() and from_point.distance_to(line[at+1])<.65: at+=1
	return line[mini(at+1,line.size()-1)]

func _process(dt:float) -> void:
	if locked or map.visible or get_tree().paused: return
	if host!=null and not dialog.visible:
		host._side.apiary.tick_honey(dt)
		host._update_clock(dt)
	elapsed+=dt
	for i in people.size():
		people[i].frame=(int(elapsed*7)+i)%12 + (24 if i<2 else 0)
	var mv:=Vector2.ZERO
	if not dialog.visible:
		mv=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
		mv+=Vector2(int(Input.is_key_pressed(KEY_D))-int(Input.is_key_pressed(KEY_A)),int(Input.is_key_pressed(KEY_S))-int(Input.is_key_pressed(KEY_W)))
		if SaveManager.stage(Q)<3:
			goal=approach()
			if pos.distance_to(H+Vector2(-14,36))<1.25 and SaveManager.stage(Q)==0: goal=H+Vector2(-14.95,36)
		if mv==Vector2.ZERO and Input.is_key_pressed(KEY_E) and SaveManager.stage(Q)<4 and goal.distance_to(pos)>.29:
			mv=pos.direction_to(goal)
		var step:=mv.normalized()*minf(.22,dt*(6.8 if Input.is_key_pressed(KEY_SHIFT) else 4.65))
		if walkable(pos+step): pos+=step
		elif walkable(pos+Vector2(step.x,0)): pos.x+=step.x
		elif walkable(pos+Vector2(0,step.y)): pos.y+=step.y
		if mv.length_squared()>.01: face=posmod(roundi(atan2(-mv.x,mv.y)*4/PI),8)
		if host!=null and step.y<0 and host.at_south_meadow(Vector2(pos.x,pos.y+host.SEAM)) and pos.y+host.SEAM<43.1:
			cross_north()
			return
		if waypoint<3 and pos.distance_to(P+Vector2(12,5))<1.58:
			patrol()
		elif waypoint>=3 and waypoint<9 and pos.distance_to(H+Vector2(-14,36))<1.3:
			waypoint=9
			refresh()
			checkpoint()
		elif waypoint==3 and pos.x< -100:
			waypoint=7
			SaveManager.set_flag("mq02_route","FOREST_EDGE")
			refresh()
		elif waypoint==10 and pos.distance_to(T+Vector2(-35,36))<1.3:
			waypoint=12
			refresh()
		near=nearest()
		hint.text="WASD  •  Đi       E  •  Theo đường       M  •  Bản đồ       C  •  Nhật ký"
		if near!="": hint.text="[ F ]   "+near+"      ·      M   Bản đồ"
		if MobilePad.active: hint.text=""
		arrow.visible=SaveManager.stage(Q)<4 and not dialog.visible
		if dialog.visible: mv=Vector2.ZERO
	hero.frame=(face+(8 if mv!=Vector2.ZERO else 0))*12+int(elapsed*(18 if mv!=Vector2.ZERO else 7))%12
	hero.position=coast.xyz(pos,coast.deck(pos)+.08)
	if host!=null:
		host._player.global_position=hero.global_position
		host._p_dir_idx=face
		host._p_moving=mv!=Vector2.ZERO and not dialog.visible
		host._p_sprinting=Input.is_key_pressed(KEY_SHIFT)
		host._update_player_anim(dt)
		host._update_view()
		if pos.y< -116:
			host._update_house_occlusion(dt)
			host._update_tree_occlusion(dt)
		host._update_camera(dt)
		host._hud.head_prompt.hide()
		if near!="" and not dialog.visible:
			host._hud.set_head_prompt_3d(host._cam.unproject_position(hero.global_position+Vector3.UP*2.25),near)
	coast.breeze(pos,elapsed)
	update_view(dt)

func update_view(dt:float) -> void:
	var sea:=1.0-smoothstep(25,75,pos.distance_to(H+Vector2(-14,36)))
	place.text="ĐƯỜNG NAM PEACEHAVEN"
	if waypoint>=3: place.text="RỪNG DAWNLIGHT"
	if pos.distance_to(H+Vector2(-14,36))<22: place.text="BẾN THUYỀN GIÓ"
	if pos.distance_to(T+Vector2(-35,36))<18: place.text="HẢI ĐĂNG BÌNH MINH"
	if SaveManager.stage(Q)>=4 and (pos.x>49 or pos.y>64 or pos.y< -146):
		place.text="AETHELGARD"
		for entry in [[1052,687,95,"KINH ĐÔ AURELIA"],[628,1025,84,"SYLVALEN"],[1024,1097,49,"VERITAS"],[1463,1795,139,"AETHELPOT"],[825,396,42,"TRẤN DAWNLIGHT"]]:
			if pos.distance_to(coast.atlas.point(entry[0],entry[1]))<entry[2]: place.text=entry[3]
		if coast.atlas.sample(pos).b8==200: place.text="HẦM PHOTONIC" if pos.y<0 else "HẦM IRON SOUL"
	coast.sky.fog_density=.004+sea*.003
	coast.sun.light_energy=1.04-.58*sea
	coast.sky.ambient_light_energy=.63-.16*sea
	for i in coast.lamps.size():
		var l:OmniLight3D=coast.lamps[i]
		l.visible=l.position.distance_to(hero.position)<15
		if l.visible: l.light_energy=2.13+.13*sin(elapsed*7+i)
	for tree in coast.trees:
		var offset:Vector3=tree.position-hero.position
		tree.visible=offset.length_squared()<760 and not (offset.z>0 and offset.z<8 and absf(offset.x)<2.02)
	coast.hull.rotation.z=.04*sin(elapsed*1.7)
	coast.hull.position.y=-.53+.08*cos(elapsed)
	if SaveManager.flag("mq02_outcome")=="FREED_WRAITH": coast.hull.position.y=-4.6
	wraith.visible=ritual and SaveManager.stage(Q)==2
	wraith.position.y=5.22+.17*sin(elapsed*2)
	wraith.frame=int(elapsed*7)%12
	closeup=move_toward(closeup,1.0 if ritual else 0.0,dt*1.3)
	var high:=1.0-smoothstep(4,12,pos.distance_to(T+Vector2(-35,36)))
	var aim:=hero.position+Vector3(0,.82,-.15)
	aim.y+=high*2.66
	aim=aim.lerp(coast.xyz(T)+Vector3(-34,6.9,35.7),closeup)
	focus=focus.lerp(aim,1.0-exp(-dt*9))
	cam.position=focus+Vector3(0,10.3-high*2,13+high*9)
	cam.look_at(focus)
	if host!=null and on_road:
		if last_region!=place.text:
			last_region=place.text
			host._hud.show_region(host.menu_region())
		host._hud.obj_label.text=task.text
		host._sync_hud_vitals_only()
		arrow.visible=arrow.visible and near==""
	var delta:=goal-pos
	var at:=pos+delta.limit_length(3.9)
	var active_cam:Camera3D=host._cam if host!=null else cam
	var screen:=active_cam.unproject_position(to_global(coast.xyz(at,coast.deck(at)+2.09+.11*sin(4*elapsed))))
	arrow.position=Vector2(clampf(screen.x,25,455),clampf(screen.y,63,220))
	arrow.rotation=delta.angle()
