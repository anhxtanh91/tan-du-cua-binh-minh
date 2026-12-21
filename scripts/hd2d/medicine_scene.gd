extends Node2D
## Pixel-art insert. Both actors, sleeves, steam and the cup share one canvas.
const LYRA := preload("res://assets/anim8/lyra.png")
const KAEL := preload("res://assets/anim8/kael.png")
const DURATION := 3.9
const INK := Color("21161f")
const SKIN := Color("efb788")
var time := 0.0
var frame := -1


func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	scale = Vector2(4,4)
	modulate.a = 0.0


func _process(delta: float) -> void:
	time = minf(DURATION,time+delta)
	modulate.a = smoothstep(0.0,0.22,time) * (1.0-smoothstep(3.63,DURATION,time))
	var next := floori(time*15.0)
	if next != frame:
		frame = next
		queue_redraw()


func _arm(shoulder: Vector2, hand: Vector2, cloth: Color) -> void:
	var elbow := shoulder.lerp(hand,0.48).round() + Vector2(0,3)
	for width in [5,3]:
		var color := INK if width == 5 else cloth
		draw_line(shoulder,elbow,color,width)
		draw_line(elbow,hand,color,width)
	draw_rect(Rect2(hand-Vector2(2,2),Vector2(4,4)),INK)
	draw_rect(Rect2(hand-Vector2(1,1),Vector2(2,2)),SKIN)


func _actor(tex: Texture2D, row: int, x: float, lean: float) -> void:
	var f := (frame/3)%12
	draw_set_transform(Vector2(x,55),lean)
	draw_texture_rect_region(tex,Rect2(-16,-38,32,40),Rect2(64*f+16,64*row+20,32,40))
	draw_set_transform(Vector2.ZERO)


func _draw() -> void:
	# A tight two-shot over the darkened room, with a backlit chapel window.
	draw_rect(Rect2(0,0,120,68),Color(0.04,0.025,0.06,0.91))
	draw_rect(Rect2(0,11,120,46),Color("352633"))
	for x in range(0,120,8):
		draw_rect(Rect2(x,11,1,46),Color("251e2a"))
	for i in range(10):
		draw_rect(Rect2(10+i*4,11,100-i*8,46),Color(1,0.64,0.28,0.035))
	for x in [24,96]:
		draw_circle(Vector2(x,24),7,INK)
		draw_rect(Rect2(x-7,24,14,16),INK)
		draw_circle(Vector2(x,24),5,Color("d48d53"))
		draw_rect(Rect2(x-5,24,10,14),Color("f1c482"))
		draw_rect(Rect2(x-1,18,2,21),Color("593735"))
		draw_rect(Rect2(x-6,26,12,2),Color("593735"))
	draw_rect(Rect2(0,46,120,11),Color("38222a"))
	for y in [10,57]:
		draw_rect(Rect2(0,y,120,1),Color("ae7845"))
	for i in range(14):
		draw_rect(Rect2(17+(i*19)%87,14+fposmod(i*7-time*3,30),0.5,0.5),Color(1,0.86,0.56,0.48))
	var offer := smoothstep(0.34,1.12,time)
	var take := smoothstep(1.15,1.78,time)
	var sip := smoothstep(1.85,2.43,time)-smoothstep(2.94,3.56,time)
	var bowl := Vector2(52+8*offer+5*take+2*sip,39-2*offer+take-4*sip).round()
	_actor(LYRA,6,44,0.045*(offer-take))
	_actor(KAEL,2,76,-0.065*sip)
	var left := bowl + Vector2(-3,2)
	var right := bowl + Vector2(3,2)
	var release := smoothstep(1.22,1.72,time)
	var reach := smoothstep(0.62,1.12,time)
	_arm(Vector2(47,36),left.lerp(Vector2(49,42),release).round(),Color("d6c5aa"))
	_arm(Vector2(73,36),Vector2(72,42).lerp(right,reach).round(),Color("875039"))
	# The rim tilts toward Kael. Steam stays behind the lip and fades as he drinks.
	for i in range(3):
		var age := fposmod(time*1.15+i*0.34,1.0)
		var pt := bowl+Vector2(i*2-2+sin(6*age+i),-2-8*age)
		draw_rect(Rect2(pt.round(),Vector2(1,2)),Color(0.68,1,0.82,(1-age)*(1-0.85*take)))
	draw_set_transform(bowl,0.32*sip)
	draw_rect(Rect2(-5,-2,10,4),INK)
	draw_rect(Rect2(-4,2,8,1),INK)
	draw_rect(Rect2(-3,3,6,1),INK)
	draw_rect(Rect2(-4,0,8,2),Color("b95632"))
	draw_rect(Rect2(-3,2,6,1),Color("71312b"))
	draw_rect(Rect2(-5,-1,10,1),Color("f4bf77"))
	draw_rect(Rect2(-4,-2,8,1),Color("91c878") if time < 2.7 else Color("653738"))
	draw_rect(Rect2(-2,0,1,1),Color("ffe0ac"))
	draw_set_transform(Vector2.ZERO)
	if release < 0.3:
		draw_rect(Rect2(left-Vector2(1,1),Vector2(2,1)),SKIN)
	if reach > 0.9:
		draw_rect(Rect2(right-Vector2(1,1),Vector2(2,1)),SKIN)
