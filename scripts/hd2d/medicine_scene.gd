extends Node
## During travel the dish, sleeve and fingers are pixels in the same frame.
var _giver: Node3D
var _receiver: Node3D
var _actor: Sprite3D
var _lyra: Sprite3D
var _original: Texture2D
var _full: Texture2D
var _empty: Texture2D
var _open: Texture2D
var _rest: Texture2D


func setup(giver: Node3D, receiver: Node3D, actor: Sprite3D) -> void:
	_actor = actor
	_giver = giver
	_receiver = receiver
	_lyra = giver.get_child(0) as Sprite3D
	_original = _lyra.texture
	var src := _original.get_image()
	if src.is_compressed():
		src.decompress()
	src.convert(Image.FORMAT_RGBA8)
	_full = _carry_sheet(src,0)
	_empty = _carry_sheet(src,1)
	_open = _carry_sheet(src,2)
	_rest = _carry_sheet(src,3)
	_lyra.texture = _full
	_lyra.frame_coords = Vector2i(0,14)


func finish() -> void:
	_lyra.texture = _original


func _carry_sheet(src: Image, mode: int) -> Texture2D:
	var sheet := Image.create(768,1024,false,Image.FORMAT_RGBA8)
	for row in [0,2,4,6,8,10,12,14]:
		if mode>=2 and row!=2 and row!=6:
			continue
		var dir: int = row%8
		var source_dir := 2 if dir==6 else dir
		var still := src.get_region(Rect2i(0,source_dir*64,64,64))
		for col in range(12):
			var frame_img := still.duplicate() as Image
			# Keep the walking skirt and boots; the serving arm stays bent.
			if row>=8:
				frame_img.blit_rect(src,Rect2i(col*64+25,(source_dir+8)*64+52,14,12),Vector2i(25,52))
			var bob := 1 if row>=8 and col%6 in [2,3] else 0
			_carry_pose(frame_img,source_dir,mode,col,bob)
			if dir==6:
				frame_img.flip_x()
			sheet.blit_rect(frame_img,Rect2i(0,0,64,64),Vector2i(col*64,row*64))
	return ImageTexture.create_from_image(sheet)


func _carry_pose(img: Image, dir: int, mode: int, col: int, bob: int) -> void:
	var ink := Color("352620")
	var cloth := Color("77704e")
	var cuff := Color("ece0be")
	var skin := Color("e7a274")
	var y := 45+bob
	if dir==4:
		# Walking away: the torso occludes the bowl, only its right edge shows.
		img.fill_rect(Rect2i(37,41,10,16),Color.TRANSPARENT)
		_draw_bowl(img,[0,0,0,0,36,y,0,mode],col%3)
		img.fill_rect(Rect2i(35,41,3,9),cloth)
		img.fill_rect(Rect2i(37,y+1,3,3),ink)
		img.fill_rect(Rect2i(37,y+1,2,2),cuff)
		return
	if dir==0:
		img.fill_rect(Rect2i(16,41,11,16),Color.TRANSPARENT)
		for side in [-1,1]:
			var shoulder := Vector2i(32+side*6,41)
			var hand := Vector2i(32+side*4,y+2)
			_stroke(img,shoulder,hand,5,ink)
			_stroke(img,shoulder,hand,3,cloth)
			img.fill_rect(Rect2i(hand.x-1,y,3,3),cuff)
		_draw_bowl(img,[0,0,0,0,32,y,0,mode],col%3)
		for x in [28,35]:
			img.fill_rect(Rect2i(x-1,y+2,3,2),skin)
		return
	if mode==3:
		return
	var elbow := Vector2i(30,46+bob)
	var palm := Vector2i(24,y+3)
	_stroke(img,Vector2i(32,41),elbow,5,ink)
	_stroke(img,Vector2i(32,41),elbow,3,cloth)
	_stroke(img,elbow,palm,4,ink)
	_stroke(img,elbow,palm,2,cloth)
	img.fill_rect(Rect2i(26,y+1,2,3),cuff)
	img.fill_rect(Rect2i(21,y+3,6,2),ink)
	if mode<2:
		_draw_bowl(img,[0,0,0,0,23,y,0,mode],col%3)
	img.fill_rect(Rect2i(22,y+3,4,1),skin)
	img.fill_rect(Rect2i(25,y+2,2,2),skin)
	img.set_pixel(25,y+2,Color("ffcc92"))


func _transfer_frame(action: Sprite3D, i: int) -> void:
	action.frame = i
	_lyra.texture = _open if i<=4 or i>=19 else _rest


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
	action.flip_h = _giver.global_position.x > _receiver.global_position.x
	_receiver.add_child(action)
	action.position = actor.position + Vector3(0,0,0.025)
	actor.hide()
	_transfer_frame(action,0)
	var tw := create_tween()
	for i in range(POSES.size()):
		tw.tween_callback(_transfer_frame.bind(action,i))
		tw.tween_interval(POSES[i][8])
	await tw.finished
	_lyra.texture = _empty
	action.hide()
	action.queue_free()
	actor.show()
