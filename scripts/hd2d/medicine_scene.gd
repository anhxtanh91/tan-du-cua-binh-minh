extends Sprite3D
## A small animated prop in the room. All positions use the actual actors.
var _giver: Node3D
var _receiver: Node3D
var _phase := 0.0
var _clock := 0.0
var facing := 1.0


func setup(giver: Node3D, receiver: Node3D) -> void:
	_giver = giver
	_receiver = receiver
	name = "HerbalMedicine"
	pixel_size = 0.024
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
	_process(0.0)


func _process(delta: float) -> void:
	_clock += delta
	var a := _giver.global_position
	var b := _receiver.global_position
	var side := facing
	var reach := smoothstep(0.0,0.85,_phase)
	var drink := smoothstep(1.05,1.65,_phase)-smoothstep(2.05,2.58,_phase)
	var back := smoothstep(2.65,3.5,_phase)
	var give := a + Vector3(side*0.20,0.53+sin(_clock*7.0)*0.012,0.06)
	var receive := b + Vector3(-side*0.20,0.51,0.065)
	global_position = give.lerp(receive,reach-back) + Vector3(side*0.08,0.19,0.015)*drink
	rotation.z = -side*drink*0.36
	frame = 3 if _phase > 1.88 else int(_clock*6.0)%3


func serve() -> void:
	var tw := create_tween()
	tw.tween_property(self,"_phase",3.55,3.55)
	await tw.finished
