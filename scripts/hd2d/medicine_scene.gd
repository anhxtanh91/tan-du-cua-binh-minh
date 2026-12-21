extends Sprite3D
## A small animated prop in the room. All positions use the actual actors.
var _giver: Node3D
var _receiver: Node3D
var _phase := 0.0
var _clock := 0.0
var _hands: Array[Sprite3D] = []


func setup(giver: Node3D, receiver: Node3D) -> void:
	_giver = giver
	_receiver = receiver
	name = "HerbalMedicine"
	pixel_size = 0.031
	offset.y = 4
	texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	var sheet := Image.create(64,16,false,Image.FORMAT_RGBA8)
	for i in range(4):
		var x := i*16
		for j in range(5):
			var w := 6 - int(j*0.8)
			sheet.fill_rect(Rect2i(x+8-w,9+j,w*2,1),Color("342329"))
			sheet.fill_rect(Rect2i(x+9-w,9+j,w*2-2,1),Color("a15739") if j<3 else Color("713834"))
		sheet.fill_rect(Rect2i(x+3,9,10,1),Color("f7c57b"))
		sheet.fill_rect(Rect2i(x+4,8,8,1),Color("98d27f") if i<3 else Color("532f27"))
		sheet.fill_rect(Rect2i(x+5,10,2,1),Color("ffe4ac"))
		if i < 3:
			for j in range(6):
				var dx := roundi(sin(float(i*2+j)))
				sheet.set_pixel(x+6+dx,7-j,Color("9fceb3"))
				sheet.set_pixel(x+10-dx,7-j,Color("c7ebc1"))
	texture = ImageTexture.create_from_image(sheet)
	hframes = 4
	for i in range(2):
		var hand := Sprite3D.new()
		var art := Image.create(8,4,false,Image.FORMAT_RGBA8)
		art.fill(Color("372731"))
		art.fill_rect(Rect2i(0,1,5,2),Color("ddc79f") if i==0 else Color("8c5438"))
		art.fill_rect(Rect2i(5,1,3,2),Color("f1b482"))
		hand.texture = ImageTexture.create_from_image(art)
		hand.texture_filter = texture_filter
		hand.cast_shadow = cast_shadow
		hand.alpha_cut = alpha_cut
		add_child(hand)
		_hands.append(hand)
	_process(0.0)


func _process(delta: float) -> void:
	_clock += delta
	var a := _giver.global_position
	var b := _receiver.global_position
	var side := 1.0 if _phase <= 0.0 or b.x >= a.x else -1.0
	var reach := smoothstep(0.0,0.85,_phase)
	var drink := smoothstep(1.05,1.65,_phase)-smoothstep(2.05,2.58,_phase)
	var back := smoothstep(2.65,3.5,_phase)
	var give := a + Vector3(side*0.26,0.53+sin(_clock*7.0)*0.012,0.06)
	var receive := b + Vector3(-side*0.25,0.51,0.065)
	global_position = give.lerp(receive,reach-back) + Vector3(side*0.06,0.2,0.015)*drink
	rotation.z = -side*drink*0.36
	frame = 3 if _phase > 1.88 else int(_clock*6.0)%3
	for i in range(2):
		var hand := _hands[i]
		var facing := side if i==0 else -side
		var shoulder := (a if i==0 else b) + Vector3(facing*0.13,0.54,0.04)
		var end := global_position + Vector3(-facing*0.088,-0.023,0.02)
		var gap := end-shoulder
		hand.visible = gap.length() < 0.43
		if hand.visible:
			hand.global_position = shoulder.lerp(end,0.5) + Vector3(0,0,0.045)
			hand.global_rotation = Vector3(0,0,atan2(gap.y,gap.x))
			hand.pixel_size = 0.033
			hand.scale.x = maxf(0.3,gap.length()/0.264)


func serve() -> void:
	var tw := create_tween()
	tw.tween_property(self,"_phase",3.55,3.55)
	await tw.finished
