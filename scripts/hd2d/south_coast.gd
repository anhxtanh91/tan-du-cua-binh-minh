extends Node3D
## Coordinates on the south coast use (east, south). Road, collision and wayfinding share one polyline.
const ROAD = [Vector2(0,0),Vector2(6,5),Vector2(12,5),Vector2(12,12),Vector2(8,16),Vector2(-2,16),Vector2(-10,19),Vector2(-14,24),Vector2(-14,29),Vector2(-14,36),Vector2(-24,36),Vector2(-30,36),Vector2(-35,36)]
const WOOD = "wood_plank_floor"
const STONE = "wall_stone"
var mats := {}
var rng := RandomNumberGenerator.new()
var trees := []
var lamps := []
var flame: MeshInstance3D
var hull: Node3D
var cart: Node3D
var water: MeshInstance3D
var sun: DirectionalLight3D
var sky: Environment

func xyz(p: Vector2, y:=0.0) -> Vector3:
	return Vector3(p.x,y,p.y)

func deck(p: Vector2) -> float:
	if p.y<0: return 0.0
	if p.x < -29.0:
		return clampf((-p.x-29.0)*0.54,0.0,2.16)
	if p.x > -8.0 and p.x < -2.0 and p.y < 21.0:
		return 0.28
	return 0.0

func mat(col: String, tex: String, tiles: Vector3) -> StandardMaterial3D:
	var key := col+tex+str(tiles)
	if mats.has(key): return mats[key]
	var m := StandardMaterial3D.new()
	m.albedo_color=Color(col)
	m.roughness=0.95
	if tex!="":
		m.albedo_texture=load("res://assets/hd2d/"+tex+".png")
		m.texture_filter=BaseMaterial3D.TEXTURE_FILTER_NEAREST_WITH_MIPMAPS
		m.uv1_scale=tiles
	if col in ["ffcc69","fff5bb","d399ff","96efff"]:
		m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mats[key]=m
	return m

func shape(mesh: Mesh, pos: Vector3, col: String, tex:="", tiles:=Vector3.ONE, parent:Node3D=null) -> MeshInstance3D:
	var n:=MeshInstance3D.new()
	n.mesh=mesh
	mesh.surface_set_material(0,mat(col,tex,tiles))
	n.position=pos
	(parent if parent else self).add_child(n)
	return n

func block(pos: Vector3, size: Vector3, col: String, tex:="", parent:Node3D=null) -> MeshInstance3D:
	var m:=BoxMesh.new()
	m.size=size
	return shape(m,pos,col,tex,Vector3(maxf(1,size.x/3),maxf(1,maxf(size.y,size.z)/3),1),parent)

func drum(pos:Vector3,bot:float,top:float,h:float,col:String,tex:="",n:=10,parent:Node3D=null) -> MeshInstance3D:
	var m:=CylinderMesh.new()
	m.radial_segments=n
	m.rings=1
	m.bottom_radius=bot
	m.top_radius=top
	m.height=h
	return shape(m,pos,col,tex,Vector3(maxf(bot*2,1),maxf(1,h/3),1),parent)

func beam(a:Vector3,b:Vector3,r:float,col:="754526",parent:Node3D=null) -> MeshInstance3D:
	var n:=block((a+b)*0.5,Vector3(r,r,a.distance_to(b)),col,"",parent)
	n.look_at_from_position(n.global_position,n.global_position+(b-a),Vector3.RIGHT if absf((b-a).normalized().y)>.99 else Vector3.UP)
	return n

func lamp(p:Vector3) -> void:
	block(p+Vector3.UP,Vector3(.115,2.25,.115),"543325")
	block(p+Vector3(0,2,0),Vector3(.48,.12,.48),"311f1b")
	block(p+Vector3(0,1.76,0),Vector3(.29,.39,.29),"ffcc69")
	block(p+Vector3(0,1.52,0),Vector3(.37,.08,.37),"473222")
	var light:=OmniLight3D.new()
	light.position=p+Vector3(0,1.64,.26)
	light.light_color=Color("ffac57")
	light.omni_range=4.6
	light.light_energy=2.3
	add_child(light)
	lamps.append(light)

func sprite(path:String,p:Vector3,h:float) -> Sprite3D:
	var s:=Sprite3D.new()
	s.texture=load("res://assets/"+path+".png")
	s.pixel_size=h/s.texture.get_height()
	s.position=p+Vector3.UP*h*.5
	s.texture_filter=BaseMaterial3D.TEXTURE_FILTER_NEAREST
	s.billboard=BaseMaterial3D.BILLBOARD_FIXED_Y
	s.alpha_cut=SpriteBase3D.ALPHA_CUT_DISCARD
	s.shaded=true
	add_child(s)
	return s

func boardwalk(x:float,z:float,w:float,d:float) -> void:
	block(Vector3(x,-.19,z),Vector3(w,.26,d),"c29062",WOOD)
	var along:=w>d
	var count:=ceili((w if along else d)/.45)
	for i in count:
		var shift:=(float(i)+.5)/count-.5
		var pos:=Vector3(x+shift*w,-.055,z) if along else Vector3(x,-.055,z+shift*d)
		var sz:=Vector3(w/count-.02,.1,d+rng.randf_range(-.08,.08)) if along else Vector3(w+rng.randf_range(-.08,.08),.1,d/count-.02)
		block(pos,sz,["f6ce96","ffe4ab","ebb67f"][i%3],"bridge/plank_"+str(i%4))
	for side in [-1,1]:
		var last:=Vector3.ZERO
		var posts:=ceili(maxf(w,d)/2.3)
		for i in posts+1:
			var q:=float(i)/posts-.5
			var p:=Vector3(x+q*w,0,z+side*(d/2-.1)) if along else Vector3(x+side*(w/2-.1),0,z+q*d)
			var rail:bool= (w>7 and z==36 and side==1 and (p.x < -17 or p.x > -11)) or (d>7 and z>29)
			drum(p-Vector3.UP*(.6 if rail else .95),.115,.12,2.1,"966040",WOOD,7)
			if rail and i>0 and (d>w or (p.x < -17 or last.x > -11)):
				beam(last+Vector3.UP*.37,p+Vector3.UP*.37,.055,"b49360")
			last=p

func hut(x:float,z:float) -> void:
	var p:=Vector3(x,0,z)
	boardwalk(x,z,4.25,4.5)
	drum(p+Vector3.UP*1.16,1.85,1.79,2.32,"f8c189","wall_timber",8)
	for i in 8:
		var a:=TAU*i/8.0
		var pt:=p+Vector3(sin(a)*1.76,1.14,cos(a)*1.76)
		block(pt,Vector3(.16,2.34,.16),"543320")
	block(p+Vector3(0,.91,1.83),Vector3(.91,1.82,.15),"896144","wall_door")
	for side in [-1,1]:
		var win:=p+Vector3(.99*side,1.23,1.43)
		block(win,Vector3(.62,.83,.19),"ffcc69").rotation.y=side*.66
		block(win+Vector3(0,0,.12),Vector3(.06,.87,.09),"492818")
	for k in 5:
		drum(p+Vector3.UP*(2.4+k*.33),2.6-.45*k,1.93-.45*k,.49,["996648","bb915c","e5b26b","cca260","bf9154"][k],"roof_wood",12)
	drum(p+Vector3.UP*4.12,.38,.09,.43,"644131")
	lamp(p+Vector3(-1.72,0,2.14))

func tower() -> void:
	var base:=Vector3(-35,2.12,34.45)
	drum(Vector3(-35,-.83,35.6),5.8,4.35,5.9,"a89b85","octo/terrace_side",12)
	for i in 12:
		block(Vector3(-29-(i+.5)/3.0,.18*(i+1)-.17,36),Vector3(.37,.34,3.05),"cec5a1",STONE)
	for i in 3:
		drum(base+Vector3.UP*(1.5+3*i),2.18-.24*i,1.94-.24*i,3,"ffe4bf",STONE,16)
		drum(base+Vector3.UP*(.18+3*i),2.35-.24*i,2.35-.24*i,.34,"655650","cobble",16)
		if i>0: block(base+Vector3(0,1.42+3*i,2.12-.24*i),Vector3(.46,1.26,.18),"242536")
	block(base+Vector3(0,1.18,2.13),Vector3(1.55,2.37,.17),"ffffff","door_arch_wood")
	drum(base+Vector3.UP*9.13,2.28,2.38,.53,"887976",STONE,16)
	for i in 10:
		var a:=TAU*i/10
		drum(base+Vector3(1.59*sin(a),10.35,1.59*cos(a)),.073,.073,2.13,"352c2b")
	drum(base+Vector3.UP*12,2.28,.2,1.48,"874939","roof_slate")
	drum(base+Vector3.UP*13.16,.14,0,.95,"372d27")
	flame=drum(base+Vector3.UP*10.4,1.46,1.46,1.92,"d399ff")
	flame.visible=false
	lamp(Vector3(-33.6,2.16,37.2))
	lamp(Vector3(-29,0,37.35))

func boat(p:Vector3) -> Node3D:
	var b:=Node3D.new()
	b.position=p
	add_child(b)
	drum(Vector3.ZERO,1.4,1.95,.57,"8e5938",WOOD,8,b).scale.z=.43
	drum(Vector3.UP*.29,1.7,1.7,.04,"49302a",WOOD,8,b).scale.z=.38
	block(Vector3.UP*1.62,Vector3(.09,3.55,.1),"5b3d29","",b)
	beam(Vector3(-1,2.9,0),Vector3(1.2,3.14,0),.08,"71492c",b)
	block(Vector3(0,2.13,0),Vector3(1.87,1.7,.065),"edd5a9","altar_cloth",b).rotation.z=.11
	return b

func forest() -> void:
	# A shallow stream cuts through the woodland at the footbridge.
	for side in [-1,1]:
		block(Vector3(-5+side*27,-.58,-3),Vector3(50,1.14,55),"cad49a","octo/grass_top")
	block(Vector3(-5,-.58,-15),Vector3(4.1,1.14,27),"cad49a","octo/grass_top")
	block(Vector3(-5,-.58,21.86),Vector3(4.1,1.14,5.3),"cad49a","octo/grass_top")
	for i in range(2,ROAD.size()-1):
		if i>=8: break
		var a:Vector2=ROAD[i]
		var b:Vector2=ROAD[i+1]
		var pt:=(a+b)/2.0
		if i==5:
			for k in 16:
				var pos:=a.lerp(b,(k+.5)/16.0)
				var y:=.22 if k<12 else -.015
				block(xyz(pos,y),Vector3(.56,.115,2.7),"ffa971","bridge/plank_"+str(k%4)).rotation.y=.359
			continue
		var w:=3.55 if i<2 else 2.7
		var n:=block(xyz(pt,.003+i*.001),Vector3(w,.026,(b-a).length()+1.12),"e7c68e","octo/gravel_path")
		n.rotation.y=atan2(b.x-a.x,b.y-a.y)
	for i in 570:
		var p:=Vector2(rng.randf_range(-26,26),rng.randf_range(-13,24))
		var d:=100.0
		for j in 7: d=minf(d,p.distance_to(Geometry2D.get_closest_point_to_segment(p,ROAD[j],ROAD[j+1])))
		if (p.y<1 and absf(p.x)<5) or absf(p.x+5)<2.1 or d<1.92 or (p.x>11 and p.y<9 and p.y>0): continue
		if d<3.5 or i%3==0:
			sprite("hd2d/octo/grass_clump",xyz(p),rng.randf_range(.28,.75))
		else:
			var tree:=sprite("hd2d/octo/pine_"+str(i%4),xyz(p),rng.randf_range(3.4,7.9))
			trees.append(tree)
	for p in [Vector2(3,.3),Vector2(9,3.3),Vector2(10.25,10),Vector2(7,14.5),Vector2(-2,14.65),Vector2(-8,19.88),Vector2(-15.8,23.4)]:
		lamp(xyz(p))
	# Defended gate east of the turning. No collision corridor beyond the patrol.
	block(Vector3(20,2.2,4),Vector3(2,4.4,23),"d8c6ac",STONE)
	for z in [1,9]:
		drum(Vector3(19,3,z),2.35,2.35,6,"cbbeb7",STONE)
		drum(Vector3(19,7,z),2.8,.12,2.9,"b44e38","roof_slate")
		block(Vector3(16.63,3,z),Vector3(.08,2,.96),"ba3633","banner_red")
	block(Vector3(18.9,1.76,5),Vector3(.21,3.55,3.55),"986642","wall_door")
	for i in 15:
		var p:=Vector3(14.95,0,1.5+i*.5)
		drum(p+Vector3.UP,.21,.19,2,"996637",WOOD,6)
		drum(p+Vector3.UP*2.24,.19,0,.48,"d2a870","",6)
	for h in [.55,1.48]:
		block(Vector3(14.73,h,5),Vector3(.15,.24,7.4),"62371f")
	for z in [2.4,7.6]:
		lamp(Vector3(14,0,z))
		block(Vector3(14,2.55,z),Vector3(.08,1.7,.08),"663820")
		block(Vector3(14,3.16,z),Vector3(.97,.61,.08),"d83525","banner_red")
	cart=Node3D.new()
	add_child(cart)
	cart.position=Vector3(12,0,8.2)
	block(Vector3(0,.64,0),Vector3(2.25,.64,1.1),"daaa77","crate_wood",cart)
	for x in [-.8,.8]: drum(Vector3(x,.44,.61),.45,.45,.15,"a97c46",WOOD,10,cart).rotation.x=PI/2

func make() -> void:
	rng.seed=431
	var world:=WorldEnvironment.new()
	sky=Environment.new()
	sky.background_mode=Environment.BG_COLOR
	sky.background_color=Color("819baa")
	sky.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	sky.ambient_light_color=Color("cedfff")
	sky.ambient_light_energy=.55
	sky.fog_enabled=true
	sky.fog_light_color=Color("92acb7")
	sky.fog_density=.004
	world.environment=sky
	if get_parent().host==null: add_child(world)
	else: world.free()
	sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-48,-31,0)
	sun.light_color=Color("ffe1ad")
	sun.light_energy=1.0
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=47
	add_child(sun)
	sun.visible=get_parent().host==null
	water=MeshInstance3D.new()
	var sea_mesh:=BoxMesh.new()
	sea_mesh.size=Vector3(240,.6,160)
	var waves:=ShaderMaterial.new()
	waves.shader=preload("res://shaders/harbor.gdshader")
	if DisplayServer.get_name()!="headless": sea_mesh.material=waves
	water.mesh=sea_mesh
	water.position=Vector3(0,-1.1,65)
	add_child(water)
	valley()
	forest()
	block(Vector3(-.1,-.61,26.75),Vector3(63,1.18,5.1),"ffdb9e","dirt_path")
	for i in 70:
		var x:=rng.randf_range(-32,25)
		if absf(x+14)<2: continue
		drum(Vector3(x,-.82,rng.randf_range(28.9,29.8)),1.3,.64,rng.randf_range(.59,1.52),"c5ac8b","cobble",6)
	boardwalk(-14,31.5,3.45,5.8)
	boardwalk(-14,36,18,4.5)
	boardwalk(-26,36,6.15,2.85)
	boardwalk(-14,41.5,2.9,7)
	boardwalk(-17,45,8.5,2.25)
	boardwalk(-5,32.1,2.55,8.4)
	for x in [-20.2,-8.9]: hut(x,31.64)
	hut(-23.35,32.5)
	hut(-4.25,38.5)
	hut(-10.25,41.1)
	for point in [Vector2(-15.56,29),Vector2(-12.45,33.7),Vector2(-21.6,37.8),Vector2(-6.45,34.1),Vector2(-15.3,41),Vector2(-20,45.94)]:
		lamp(xyz(point))
	for p in [Vector2(-19,34.4),Vector2(-8,37.7),Vector2(-15.7,34.42),Vector2(-18,44.47)]:
		drum(xyz(p,.42),.39,.36,.84,"ffffff","barrel_wood")
	for i in 18:
		drum(Vector3(rng.randf_range(-27,-21),-.6,rng.randf_range(43,47)),.95,.28,rng.randf_range(.9,1.95),"675d53","cobble",6)
	for i in 11:
		var a:=PI*i/10.0
		drum(Vector3(-5+3*cos(a),-.15+sin(a)*2.25,26.15),1.54,1.39,2.5,"81776a","octo/terrace_side",7)
	block(Vector3(-5,1.01,26.24),Vector3(3.46,2.1,.38),"1c1d24")
	boat(Vector3(-22,-.29,45)).rotation.z=-.55
	boat(Vector3(-18,-.5,40))
	boat(Vector3(-9,-.54,45.5))
	hull=boat(Vector3(-32,-.45,44))
	tower()

# In local metres the south gate is at -144. World z = local z + 170.
const NORTH=-144.0
const MAIN=[Vector2(0,-146),Vector2(0,-138),Vector2(7,-130),Vector2(17,-124),Vector2(19,-116),Vector2(12,-110),Vector2(-1,-106),Vector2(-9,-98),Vector2(-6,-91),Vector2(9,-86),Vector2(24,-81),Vector2(31,-71),Vector2(28,-63),Vector2(13,-58),Vector2(6,-49),Vector2(9,-40),Vector2(22,-34),Vector2(23,-25),Vector2(14,-17),Vector2(3,-13),Vector2(0,-6),Vector2(0,0),Vector2(6,5),Vector2(12,5)]
const WEST=[Vector2(7,-130),Vector2(-6,-126),Vector2(-17,-117),Vector2(-19,-107),Vector2(-9,-98)]
const EAST=[Vector2(24,-81),Vector2(38,-84),Vector2(48,-76),Vector2(47,-64),Vector2(34,-53),Vector2(31,-43),Vector2(22,-34)]
const HOLLOW=[Vector2(-6,-91),Vector2(-19,-82),Vector2(-26,-68),Vector2(-16,-58),Vector2(-4,-61),Vector2(6,-49)]
const Woods=preload("res://scripts/hd2d/woods_big.gd")
var trails:Array=[]
var trunks:Dictionary={}
var groves:Dictionary={}
var smoke:Array=[]

func trail_distance(p:Vector2) -> float:
	var d:=INF
	for line in trails:
		for v in line: d=minf(d,p.distance_squared_to(v))
	return sqrt(d)

func valley_walk(p:Vector2) -> bool:
	if p.y<NORTH-1 or p.x< -35 or p.x>56: return false
	if p.y< -117 and p.x< -28.4:
		return p.x>= -30 and absf(p.y+129.9)<1.6
	if p.y< -137: return absf(p.x)<2.2
	if p.y> -14: return trail_distance(p)<3.2
	for point in trunks.get(Vector2i(p.floor()),[]):
		if p.distance_squared_to(point)<.48: return false
	return true

func valley() -> void:
	# Keep the camp footprint clear. A short spur meets its east opening.
	block(Vector3(20.8,-.52,-86.5),Vector3(98.4,1,117),"cdddac","octo/grass_top")
	block(Vector3(-41.2,-.52,-72.5),Vector3(25.6,1,89),"cdddac","octo/grass_top")
	var spur=Woods.smooth([Vector2(-29.3,-129.9),Vector2(-24,-129.9),Vector2(-18,-126),Vector2(-12,-124),Vector2(-6,-126)],.55)
	var gravel=ShaderMaterial.new()
	gravel.shader=preload("res://shaders/valley_track.gdshader")
	gravel.set_shader_parameter("track",load("res://assets/hd2d/road_dirt.png"))
	gravel.set_shader_parameter("width_m",2.4)
	add_child(Woods.ribbon(spur,2.4,.04,gravel))
	var lines:=[MAIN,WEST,EAST,HOLLOW]
	for j in lines.size():
		var path:=Woods.smooth(lines[j],.68)
		trails.append(path)
		var m:=ShaderMaterial.new()
		m.shader=preload("res://shaders/valley_track.gdshader")
		m.set_shader_parameter("track",load("res://assets/hd2d/road_dirt.png"))
		m.set_shader_parameter("width_m",4.1 if j==0 else 2.45)
		add_child(Woods.ribbon(path,4.1 if j==0 else 2.45,.042-j*.006,m))
	# Open glades, ruins, fork markers and a wayside camp.
	for v in [Vector2(-19,-110),Vector2(48,-71),Vector2(-26,-68),Vector2(13,-58),Vector2(19,-116),Vector2(7,-130),Vector2(24,-81),Vector2(22,-34)]:
		lamp(xyz(v+Vector2(2.25,-1.8)))
		for side in [-1,1]:
			drum(xyz(v+Vector2(2.9+side*.46,-2.6),.41),.41,.38,.84,"ffffff","barrel_wood")
	for p in [Vector2(-21,-72),Vector2(39,-66),Vector2(-13,-111)]:
		sprite("hd2d/octo/"+("tower_ruin" if p.x< -19 else "tent_a"),xyz(p),5.5)
		sprite("hd2d/octo/loot_chest",xyz(p+Vector2(1.9,.6)),.85)
	for p in [Vector2(0,-141),Vector2(8,-86),Vector2(9,-41),Vector2(-1,-6)]:
		for side in [-1,1]: lamp(xyz(p+Vector2(side*2.65,0)))
	for i in 1020:
		var p:=Vector2(rng.randf_range(-47,63),rng.randf_range(-136,-14))
		var dist:=trail_distance(p)
		if dist<2.85: continue
		var key:=Vector2i((p/16).floor())
		if not groves.has(key):
			var group:=Node3D.new()
			add_child(group)
			groves[key]=group
		var shrub:=dist<4 or i%4==0
		var t:=sprite("hd2d/octo/"+("grass_clump" if shrub else "pine_"+str(i%4)),xyz(p),rng.randf_range(.35,.8) if shrub else rng.randf_range(4.2,8.7))
		# Leave both gate spans and the south-facing camera corridor clear.
		if (p.x< -25 and p.y< -115) or Woods.dist_to_line(p,spur)<2.6 or (not shrub and Rect2(-7,-136,28,22).has_point(p)):
			t.queue_free()
			continue
		t.reparent(groves[key],false)
		if not shrub:
			for x in range(-1,2):
				for y in range(-1,2):
					var cell:=Vector2i(p.floor())+Vector2i(x,y)
					if not trunks.has(cell): trunks[cell]=[]
					trunks[cell].append(p)
	for i in 9:
		var puff:=MeshInstance3D.new()
		var ball:=SphereMesh.new()
		ball.radial_segments=6
		ball.rings=3
		var ink:=StandardMaterial3D.new()
		ink.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		ink.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		ball.material=ink
		puff.mesh=ball
		add_child(puff)
		smoke.append(puff)

func breeze(p:Vector2,time:float) -> void:
	for k in groves:
		var group:Node3D=groves[k]
		group.visible=(Vector2(k)*16+Vector2(8,8)).distance_squared_to(p)<1521
		if group.visible:
			for t in group.get_children():
				var dx:float=absf(t.position.x-p.x)
				var dz:float=t.position.z-p.y
				t.visible=not (dx<1.85 and dz>0 and dz<6.4)
	for i in smoke.size():
		var f:=fposmod(time*.62+i/9.0,1.0)
		var n:MeshInstance3D=smoke[i]
		n.visible=p.y<0
		n.position=xyz(p, .95+f*.92)+Vector3(.34-1.88*f,.06*sin(f*12),.15+f*.88)
		n.scale=Vector3.ONE*(.095+f*.34)
		n.mesh.material.albedo_color=Color(.055,.025,.078,.74*(1-f))
