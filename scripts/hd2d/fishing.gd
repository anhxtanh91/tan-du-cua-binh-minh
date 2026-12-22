extends CanvasLayer

const WATER=["Ao Peacehaven","Hồ Anh Đào","Biển Tây Nam"]
const FISH=["Cá diếc","Cá chép vàng","Cá trắm","Cá hồi bạc","Cá thu","Cá ngừ vây xanh"]
const VALUE=[3,6,6,10,9,16]
enum {WAIT,BITE,REEL,END}
var site:=0
var phase:=WAIT
var timer:=0.0
var clock:=0.0
var marker:=0.0
var target:=0.0
var progress:=.3
var speed:=0.0
var fish_speed:=0.0
var aim:=0.0
var change:=0.0
var rare:=false
var rng:=RandomNumberGenerator.new()
var message:=""
var panel:=Control.new()

func _ready():
	add_to_group("fishing_panel")
	layer=96
	process_mode=Node.PROCESS_MODE_ALWAYS
	panel.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(panel)
	panel.draw.connect(paint)
	hide()
	set_process(false)

func start(where:int):
	if visible or not SaveManager.has_item("steel_hook") or get_tree().paused: return
	site=where
	show()
	get_tree().paused=true
	set_process(true)
	cast()

func cast():
	phase=WAIT
	timer=randf_range(1.3,3.4)
	progress=.3
	message="Chờ phao chìm…"

func close():
	hide()
	set_process(false)
	get_tree().paused=false

func finish(msg:String):
	phase=END
	message=msg
	timer=.45

# All heights measured from the bottom of a 178px water column.
const HEIGHT=178.0
func radius() -> float:
	return [34.,28.,23.][site]

func strike():
	match phase:
		WAIT: finish("Giật quá sớm • Cá đã bơi đi")
		BITE:
			phase=REEL
			speed=0
			fish_speed=0
			change=.55
			marker=radius()
			target=marker+7
			aim=target
			rare=rng.randf()<.25
		END:
			if timer<=0: cast()

func reel(dt:float,lift:bool):
	var r=radius()
	speed=clampf(speed+(510 if lift else -395)*dt,-195,184)
	marker+=speed*dt
	if marker<r:
		marker=r
		speed=absf(speed)*.35
	elif marker>HEIGHT-r:
		marker=HEIGHT-r
		speed=0
	change-=dt
	var pace:float=[49.,73.,98.][site]*(1.16 if rare else 1.)
	if change<=0:
		change=rng.randf_range(.72,1.68)-.12*site
		aim=clampf(target+rng.randf_range(-1,1)*pace*1.5,7,HEIGHT-7)
		if absf(aim-target)<26: aim=clampf(target+(36 if target<90 else -36),7,HEIGHT-7)
	fish_speed=move_toward(fish_speed,clampf((aim-target)*4,-pace,pace),dt*pace*6)
	target=clampf(target+fish_speed*dt,6,HEIGHT-6)
	progress=clampf(progress+dt*((.165-.018*site) if absf(target-marker)<=r else -.19),0,1)
	if progress<=0:
		finish("Cá đã tuột khỏi lưỡi câu")
	elif progress>=1:
		var idx=2*site+int(rare)
		SaveManager.add("ch01_side/fish%d"%idx,1)
		finish("Bắt được %s  •  %d vàng tại Haldor"%[FISH[idx],VALUE[idx]])

func _input(e):
	if not visible: return
	get_viewport().set_input_as_handled()
	if e is InputEventMouseButton and e.pressed and e.button_index==MOUSE_BUTTON_LEFT: strike()
	if not e is InputEventKey or not e.pressed or e.echo: return
	if e.keycode in [KEY_ESCAPE,KEY_X]: close()
	elif e.keycode in [KEY_F,KEY_SPACE,KEY_ENTER]: strike()

func _process(dt):
	clock+=dt
	timer-=dt
	if phase==REEL:
		var lift=Input.is_key_pressed(KEY_F) or Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_ENTER) or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
		var left=minf(dt,.12)
		while left>0 and phase==REEL:
			var step=minf(left,1./120)
			reel(step,lift)
			left-=step
	elif timer<=0:
		if phase==WAIT:
			phase=BITE
			timer=1.65-.23*site
			message="CÁ CẮN CÂU!   •   Nhấn F"
		elif phase!=END: finish("Cá đã tuột khỏi lưỡi câu")
	panel.queue_redraw()

func rect(x,y,w,height,c):
	panel.draw_rect(Rect2(x,y,w,height),Color(c))

func caption(txt,y,size,c):
	panel.draw_string(ThemeDB.fallback_font,Vector2(40,y),txt,HORIZONTAL_ALIGNMENT_CENTER,400,size,Color(c))

func paint():
	if phase==REEL:
		rect(185,5,110,207,"d4ac65")
		rect(187,7,106,203,"10222b")
		caption(WATER[site],21,11,"ffdc94")
		for i in 9:
			rect(194,26+i*20,70,20,["387780","2c646e","285860","214952","1d424e","1c3d4b","183743","142f3a","112a36"][i])
			rect(194,26+i*20,6,1,"bdc8ae")
			rect(204+fposmod(i*23,52),203-fposmod(i*37+clock*21,172),2,2,"86bbc6")
		var top=204-marker-radius()
		var inside=absf(marker-target)<=radius()
		rect(196,top,66,2*radius(),"67db9c99" if inside else "65bf8d55")
		for y in [top,top+2*radius()-2]: rect(196,y,66,2,"aaf5b7")
		var y=204-target
		var x=228+sin(clock*6)*4
		var tone="ffc759" if rare else "d5faf5"
		rect(x-13,y-5,4,10,tone)
		rect(x-9,y-2,18,5,tone)
		rect(x-6,y-5,14,10,tone)
		rect(x-3,y-7,5,3,"e47a46")
		rect(x+8,y-3,4,6,tone)
		rect(x+5,y-3,2,3,"1c1e29")
		rect(271,26,14,178,"071218")
		rect(273,204-178*progress,10,178*progress,"ffcc65" if inside else "df8164")
		rect(62,215,356,46,"0c1b25f5")
		caption("Giữ F để nâng  •  Thả để hạ  •  X để rời",233,12,"fcdaa1")
		caption("Giữ cá trong vùng xanh   ·   %d%%"%int(progress*100),251,11,"a8e1cc")
		return
	rect(60,139,360,113,"d9b477")
	rect(61,140,358,111,"0d1b24")
	caption(WATER[site],157,12,"ffdf9b")
	for i in 5: rect(69,163+i*7,342,7,["193541","1c4350","205260","266474","287484"][i])
	for i in 36:
		rect(72+fposmod(i*97+clock*13,318),167+(i*19)%29,5+i%12,1,"84d5c990")
	var x=240+6*sin(clock*2)
	var y=182+2*sin(clock*4)+(11 if phase==BITE else 0)
	panel.draw_line(Vector2(80,164),Vector2(x,y),Color("f9efc5"),1)
	for i in 3:
		panel.draw_arc(Vector2(x,188),3+fposmod(clock*10+5*i,15),0,TAU,20,Color("a1edd788"))
	rect(x-3,y-7,6,7,"f95f40")
	rect(x-3,y,6,5,"fff6cb")
	caption(message,216,13,"ffcd73" if phase==BITE else "fff2d4")
	var hint="F khi phao chìm" if phase==WAIT else ("F  •  Giật cần" if phase==BITE else "F  •  Thả lại")
	caption(hint+"       X  •  Rời đi",238,11,"93d8cb")
