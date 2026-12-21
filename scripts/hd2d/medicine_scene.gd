extends Sprite3D
## A small animated prop in the room. All positions use the actual actors.
var _giver: Node3D
var _receiver: Node3D
var _actor: Sprite3D
var _clock := 0.0
var facing := 1.0


func setup(giver: Node3D, receiver: Node3D, actor: Sprite3D) -> void:
	_actor = actor
	_giver = giver
	_receiver = receiver
	name = "HerbalMedicine"
	pixel_size = actor.pixel_size
	shaded = actor.shaded
	offset.y = 2
	texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	var sheet := Image.create(64,16,false,Image.FORMAT_RGBA8)
	for i in range(4):
		_draw_bowl(sheet,[0,0,0,0,i*16+8,8,0,int(i==3)],i)
	texture = ImageTexture.create_from_image(sheet)
	hframes = 4
	_process(0.0)


func _process(delta: float) -> void:
	_clock += delta
	var a := _giver.global_position
	global_position = a + Vector3(facing*0.185,0.48+sin(_clock*7.0)*0.009,0.06)
	frame = 3 if empty else int(_clock*6.0)%3


var empty := false
# Coordinates in Kael's 64px west-facing frame. Elbow, palm, rim centre,
# rim height, tilt, drained, duration. Duplicate contact poses lock the rim
# while fingers close or open. The east-facing sheet is mirrored as a unit.
const POSES := [
	[32,44,32,49,21,45,0,0,.12],
	[31,44,28,49,21,45,0,0,.10],
	[30,44,25,48,21,45,0,0,.12],
	[29,44,23,48,21,45,0,0,.24],
	[29,44,24,47,22,44,0,0,.10],
	[29,44,25,46,23,43,0,0,.19],
	[29,44,24,44,22,41,0,0,.10],
	[29,43,24,42,22,39,0,0,.10],
	[29,42,24,40,22,37,0,0,.10],
	[29,41,24,38,22,35,0,0,.18],
	[29,40,24,37,22,34,1,0,.23],
	[29,39,24,36,22,33,2,0,.22],
	[29,39,24,36,22,33,2,1,.23],
	[29,40,24,37,22,34,1,1,.14],
	[29,41,24,38,22,35,0,1,.10],
	[29,42,24,40,22,37,0,1,.10],
	[29,43,24,42,22,39,0,1,.10],
	[29,44,24,44,22,41,0,1,.10],
	[29,44,25,46,23,43,0,1,.32],
	[29,44,24,47,22,44,0,1,.12],
	[29,44,23,48,21,45,0,1,.25],
	[30,44,25,48,21,45,0,1,.12],
	[31,44,28,49,21,45,0,1,.12],
	[32,44,32,49,21,45,0,1,.10]
]


func _stroke(img: Image, a: Vector2i, b: Vector2i, width: int, col: Color) -> void:
	var steps := maxi(1, maxi(absi(a.x-b.x),absi(a.y-b.y)))
	for i in range(steps+1):
		var pt := Vector2i(Vector2(a).lerp(Vector2(b),float(i)/steps).round())
		img.fill_rect(Rect2i(pt-Vector2i.ONE*(width>>1),Vector2i.ONE*width),col)


func _pose(base: Image, p: Array, index: int) -> Image:
	var img := base.duplicate() as Image
	var elbow := Vector2i(p[0],p[1])
	var grip := Vector2i(p[2],p[3])
	var shoulder := Vector2i(32,39)
	var ink := Color("302020")
	# Replace the hanging vambrace with the tunic beneath it.
	if index > 0 and index < POSES.size()-1:
		img.fill_rect(Rect2i(30,41,5,9),Color("492f26"))
		img.fill_rect(Rect2i(33,41,2,9),Color("372321"))
		img.fill_rect(Rect2i(30,44,5,1),Color("71503b"))
		_stroke(img,shoulder,elbow,5,ink)
		_stroke(img,shoulder,elbow,3,Color("624337"))
		img.blit_rect(base,Rect2i(29,36,6,5),Vector2i(29,36))
		_stroke(img,elbow,grip,4,ink)
		_stroke(img,elbow,grip,2,Color("796454"))
		_stroke(img,elbow-Vector2i.DOWN,grip-Vector2i.DOWN,1,Color("ac9273"))
	if index in [10,11,12,13]:
		img.fill_rect(Rect2i(26,31,2,1),Color("683c30"))
		img.set_pixel(27,30,Color("cb8b62"))
	_draw_bowl(img,p,index)
	if index > 0 and index < POSES.size()-1:
		img.fill_rect(Rect2i(grip.x-2,grip.y-1,4,3),ink)
		img.fill_rect(Rect2i(grip.x-1,grip.y-1,3,2),Color("b77351"))
		img.set_pixel(grip.x-1,grip.y-1,Color("f7bd87"))
		if index>=3 and index<=20:
			img.set_pixel(grip.x,grip.y-2,Color("eaa977"))
	return img


func _draw_bowl(img: Image, p: Array, index: int) -> void:
	var ink := Color("302020")
	# The far lip rises while the near edge stays at the mouth.
	for x in range(-4,4):
		var y: int = p[5] + roundi(float(x*p[6])/4.0)
		var h := 4 if absi(x*2+1)<5 else (3 if absi(x*2+1)<7 else 2)
		img.fill_rect(Rect2i(p[4]+x,y,1,h),ink)
		img.set_pixel(p[4]+x,y,Color("f7c57b"))
		if h>=3:
			img.set_pixel(p[4]+x,y+1,Color("ae5936"))
			if p[7]==0 and x>=-3+int(p[6])*2 and x<=2:
				img.set_pixel(p[4]+x,p[5]+int(p[6]),Color("98d27f"))
	if p[7]==0 and p[6]==0 and index<8:
		for j in range(1,5):
			img.set_pixel(p[4]-2+roundi(sin(float(index+j))),p[5]-j,Color("a3b7ae"))


func serve() -> void:
	var actor := _actor
	var source := actor.texture.get_image()
	if source.is_compressed():
		source.decompress()
	source.convert(Image.FORMAT_RGBA8)
	var base := source.get_region(Rect2i(0,128,64,64))
	var sheet := Image.create(64*POSES.size(),64,false,Image.FORMAT_RGBA8)
	for i in range(POSES.size()):
		sheet.blit_rect(_pose(base,POSES[i],i),Rect2i(0,0,64,64),Vector2i(i*64,0))
	var action := Sprite3D.new()
	action.texture = ImageTexture.create_from_image(sheet)
	action.hframes = POSES.size()
	action.pixel_size = actor.pixel_size
	action.offset = actor.offset
	action.shaded = actor.shaded
	action.modulate = actor.modulate
	action.cast_shadow = actor.cast_shadow
	action.texture_filter = actor.texture_filter
	action.alpha_cut = actor.alpha_cut
	action.flip_h = facing < 0
	_receiver.add_child(action)
	action.position = actor.position + Vector3(0,0,0.025)
	actor.hide()
	hide()
	var tw := create_tween()
	for i in range(POSES.size()):
		tw.tween_callback(action.set_frame.bind(i))
		tw.tween_interval(POSES[i][8])
	await tw.finished
	empty = true
	frame = 3
	action.hide()
	action.queue_free()
	actor.show()
	show()
