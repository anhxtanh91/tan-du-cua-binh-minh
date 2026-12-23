extends RefCounted

# Degrees in screen space. Each strike has anticipation, contact and recovery.
const ANGLES := [[-119,-79,-23,31,53,42],[61,43,11,-36,-63,-48],[-87,-68,-16,33,64,48]]
const REACH := [6,8,11,11,9,6]
const LEAN := [0,-1,2,3,2,0]

static func _stroke(img: Image,a: Vector2,b: Vector2,r: int,ink: Color) -> void:
	var steps := maxi(1,ceili(a.distance_to(b)*1.5))
	for j in range(steps+1):
		var p := Vector2i(a.lerp(b,float(j)/steps).round())
		img.fill_rect(Rect2i(p.x-r,p.y-r,2*r+1,2*r+1).intersection(Rect2i(0,0,64,64)),ink)

static func build(tex: Texture2D) -> Texture2D:
	var src := tex.get_image()
	if src.is_compressed():
		src.decompress()
	src.convert(Image.FORMAT_RGBA8)
	var atlas := Image.create(384,768,false,Image.FORMAT_RGBA8)
	for row in range(12):
		var dir := 1+2*int(row/3)
		var back := dir==3 or dir==5
		var combo := row%3
		for k in range(6):
			var body := src.get_region(Rect2i(0,64*dir,64,64))
			if dir<4:
				body.flip_x()
			var frame := Image.create(64,64,false,Image.FORMAT_RGBA8)
			var lean: int = LEAN[k]
			var dy := 1 if k==2 or k==3 else 0
			for y in range(23,62):
				var shift := roundi(lean*clampf((56.0-y)/13.0,0,1))
				frame.blit_rect(body,Rect2i(12,y,40,1),Vector2i(12+shift,y+(dy if y<51 else 0)))
			var a := deg_to_rad(float(ANGLES[combo][k])+(-27 if back else 14))
			var ray := Vector2.from_angle(a)
			var crossbar := Vector2(-ray.y,ray.x)
			var shoulder := Vector2(36 if back else 30,40+dy)+Vector2.RIGHT*lean
			var grip := Vector2(32+REACH[k]+lean, (37 if back else 44)+ray.y*4+dy)
			var elbow := shoulder.lerp(grip,0.5)+Vector2(-1,3)
			var dark := Color("271c22")
			var guard := grip+ray*3
			var tip: Vector2 = grip+ray*min(16.0,(61.0-grip.x)/maxf(0.01,ray.x),(61.0-grip.y)/maxf(0.01,ray.y))
			_stroke(frame,grip-ray*3,tip,1,dark)
			_stroke(frame,guard,tip,1,Color("758aa3"))
			_stroke(frame,guard-crossbar,tip,0,Color("f7ffff"))
			_stroke(frame,guard,tip,0,Color("c5dbe8"))
			_stroke(frame,guard-crossbar*3,guard+crossbar*3,1,dark)
			_stroke(frame,guard-crossbar*3,guard+crossbar*3,0,Color("efba5e"))
			_stroke(frame,shoulder,elbow,2,dark)
			_stroke(frame,elbow,grip,2,dark)
			_stroke(frame,shoulder,elbow,1,Color("795337"))
			_stroke(frame,elbow,grip,1,Color("9b6942"))
			_stroke(frame,shoulder-Vector2.UP,shoulder+Vector2.RIGHT,1,Color("726961"))
			_stroke(frame,grip,grip+ray,1,Color("d89a65"))
			if back:
				frame.blend_rect(body,Rect2i(19,23,18,17),Vector2i(19+lean,23+dy))
			if dir<4:
				frame.flip_x()
			atlas.blit_rect(frame,Rect2i(0,0,64,64),Vector2i(k*64,row*64))
	return ImageTexture.create_from_image(atlas)

static func input_axis() -> Vector2:
	return Vector2(
		int(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-int(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),
		int(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-int(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)))

static func play(sprite: Sprite3D,atlas: Texture2D,dir: int,combo: int,time_left: float) -> void:
	if sprite.texture != atlas:
		sprite.texture = atlas
		sprite.hframes = 6
		sprite.vframes = 12
	sprite.flip_h = false
	var strike_row := int(dir/2)*3+combo-1
	sprite.frame_coords = Vector2i(int(clampf(1.0-time_left/0.28,0,0.999)*6),strike_row)
	