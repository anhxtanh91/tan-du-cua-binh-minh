extends Node3D
const ORIGIN=Vector2i(464,296)
const TEX=preload("res://assets/hd2d/atlas.png")
const PATHS=preload("res://scripts/hd2d/atlas_paths.gd").ROUTES
const TUNNELS=preload("res://scripts/hd2d/atlas_paths.gd").TUNNELS
const H=Vector2(-140,15)
const T=Vector2(-170,-36)
const P=Vector2(34,-86)
var mask:Image
var c
var surface:=MeshInstance3D.new()
var mat:=ShaderMaterial.new()
var chunks:={}
var prev:=Vector2i(999,999)
var blockers:={}
var arches:=[]
var bridges:=[]
var roofs:=[]
var forts:=[]
func sample(p:Vector2)->Color:
	var xy:=Vector2i(p.round())+ORIGIN
	if xy.x<0 or xy.y<0 or xy.x>=1176 or xy.y>=1272: return Color8(0,255,250)
	return mask.get_pixelv(xy)
func height(p:Vector2)->float:
	var v:=sample(p)
	return maxf(0,(v.r8-24)/12.0)
func build(owner_coast)->void:
	c=owner_coast
	mask=TEX.get_image()
	if mask.is_compressed(): mask.decompress()
	var plane:=PlaneMesh.new()
	plane.size=Vector2(112,112)
	plane.subdivide_width=111
	plane.subdivide_depth=111
	mat.shader=preload("res://shaders/atlas.gdshader")
	mat.set_shader_parameter("atlas",TEX)
	for pair in [["grass","octo/grass_top"],["dirt","road_dirt"],["rock","octo/terrace_side"]]:
		mat.set_shader_parameter(pair[0],load("res://assets/hd2d/"+pair[1]+".png"))
	plane.material=mat
	surface.mesh=plane
	surface.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	surface.extra_cull_margin=20
	add_child(surface)
	for pair in [[769,293],[897,302],[1005,211],[1161,216],[1131,260],[1130,1051]]:
		span(point(pair[0],pair[1]))
	for line in TUNNELS:
		var last:Vector2=line[0]
		for i in range(1,line.size()):
			var at:Vector2=line[i]
			if at.distance_to(last)<3.6 and i+1<line.size(): continue
			var axis:=at-last
			arch(last.lerp(at,.5),axis,arches.size()%4==0)
			last=at
	for site in [[1052,687,"7d3440"],[1463,1795,"287084"],[1024,1097,"515766"],[628,1025,"326345"]]:
		var plaza:=point(site[0],site[1])
		for side in [-1,1]:
			var base:=plaza+Vector2(side*5,-6)
			c.drum(c.xyz(base,3),2.1,2,6,"cdbca0",c.STONE)
			c.drum(c.xyz(base,6),2.38,2.38,.55,"e4cda2",c.STONE)
			c.drum(c.xyz(base,8),2.5,.08,3.8,site[2],"roof_slate")
			c.block(c.xyz(base+Vector2(0,2),4),Vector3(.63,1.5,.1),"ffcc69")
			c.lamp(c.xyz(base+Vector2(-side*2.3,2.1)))
			forts.append(base)
		c.block(c.xyz(plaza+Vector2(0,-6),5.2),Vector3(8,1.6,2.5),"c5ad88",c.STONE)
	update(Vector2(7,-130))
func point(x:float,y:float)->Vector2:
	return (Vector2(x,y)-Vector2(746,202))*.62-Vector2(0,170)
func span(at:Vector2)->void:
	# Fit the timber deck to the centre of the crossing.
	var best:=999.0
	var mid:=at
	for i in range(-8,9):
		for j in range(-8,9):
			var q:=at+Vector2(i,j)
			var v:=sample(q)
			var score:=v.g8+q.distance_to(at)
			if v.b8==250 and score<best:
				best=score
				mid=q
	if best>90: return
	var dir:=Vector2.RIGHT
	var cost:=9999.0
	for i in 36:
		var d:=Vector2.RIGHT.rotated(PI*i/36)
		var score:=0
		for k in range(-6,7): score+=sample(mid+d*k).g8
		if score<cost:
			cost=score
			dir=d
	var root:=Node3D.new()
	add_child(root)
	root.position=c.xyz(mid,.04)
	root.rotation.y=-dir.angle()
	for i in range(-16,17):
		c.block(Vector3(i*.45,0,0),Vector3(.445,.1,3.2),"e0b579","bridge/plank_"+str(absi(i)%4),root)
		if i%4==0:
			for side in [-1,1]: c.block(Vector3(i*.45,.22,side*1.58),Vector3(.15,1.55,.15),"896044",c.WOOD,root)
	for side in [-1,1]: c.block(Vector3(0,.89,side*1.58),Vector3(14.6,.11,.12),"aa8059",c.WOOD,root)
	bridges.append([mid,dir])
func arch(p:Vector2,axis:Vector2,torch:bool)->void:
	arches.append(p)
	var normal:=axis.normalized().orthogonal()
	for side in [-1,1]:
		c.block(c.xyz(p+normal*side*2.65,1.6),Vector3(.46,3.4,.42),"917357",c.WOOD)
		if torch and side<0: c.lamp(c.xyz(p-normal*2.28))
	var roof=c.block(c.xyz(p,4.75),Vector3(axis.length()+.65,2.9,6.4),"655e57","octo/terrace_side")
	roof.rotation.y=-axis.angle()
	roofs.append(roof)

func can_walk(p:Vector2)->bool:
	for fort in forts:
		if p.distance_squared_to(fort)<4.4: return false
	if p.x< -454 or p.x>699 or p.y< -287 or p.y>955: return false
	var v:=sample(p)
	for bridge in bridges:
		var along:Vector2=p-bridge[0]
		if along.length_squared()>60: continue
		var q:=along.rotated(-bridge[1].angle())
		if absf(q.x)<7.4:
			if absf(q.y)<1.28: return true
			if absf(q.y)<1.86: return false
	if v.b8>225: return false
	if v.b8>175 and v.g8>86: return false
	if v.g8<91: return true
	for item in blockers.get(Vector2i((p/16).floor()),[]):
		if item[0].distance_squared_to(p)<item[1]: return false
	return true
func populate(key:Vector2i)->void:
	var group:=Node3D.new()
	add_child(group)
	chunks[key]=group
	blockers[key]=[]
	var rng:=RandomNumberGenerator.new()
	rng.seed=hash(key)
	for i in 46:
		var p:=Vector2(key)*16+Vector2(rng.randf_range(1,15),rng.randf_range(1,15))
		var v:=sample(p)
		if v.g8<109 or v.b8>=175 or (p.y< -119 and p.x<66 and p.x> -165) or (p.distance_to(P)<18) or p.distance_to(H)<23 or p.distance_to(T+Vector2(-35,36))<12: continue
		var pos:=Vector3(p.x,height(p)-.09,p.y)
		if v.b8==150 and v.g8>178 and blockers[key].is_empty():
			if forts.any(func(fort): return p.distance_squared_to(fort)<45): continue
			c.block(pos+Vector3.UP*1.46,Vector3(4,3,4),"dcc397","wall_timber",group)
			c.block(pos+Vector3(0,1,2.02),Vector3(1.1,2,.12),"986642","wall_door",group)
			for side in [-1,1]:
				c.block(pos+Vector3(side*1.3,1.65,2.04),Vector3(.72,.84,.12),"ffcc69","",group)
				c.block(pos+Vector3(side*1.2,3.54,0),Vector3(2.98,.35,5.1),"a35d42","roof_slate",group).rotation.z=-side*.54
			blockers[key].append([p,6.5])
			continue
		var tree:=i<(15 if v.b8==100 else 4) and v.g8>133 and v.b8!=150
		if MobilePad.active and not tree and i%2==1:
			rng.randf() # Preserve placement of subsequent obstacles.
			continue
		var prop=c.sprite("hd2d/octo/"+("pine_"+str(i%4) if tree else "grass_clump"),pos,rng.randf_range(4.3,7.6) if tree else rng.randf_range(.26,.68))
		prop.reparent(group,false)
		if tree: blockers[key].append([p,.16])
func update(p:Vector2)->void:
	var center:=Vector2i((p/16).floor())
	if center!=prev:
		prev=center
		surface.position=c.xyz(Vector2(center)*16)
		mat.set_shader_parameter("center",Vector2(center)*16)
		for k in chunks.keys():
			if (k-center).length_squared()>8:
				chunks[k].queue_free()
				chunks.erase(k)
				blockers.erase(k)
		for i in range(-2,3):
			for j in range(-2,3):
				var k:=center+Vector2i(i,j)
				if not chunks.has(k): populate(k)
	for i in arches.size():
		roofs[i].visible=arches[i].distance_squared_to(p)>100
	for k in chunks:
		if (k-center).length_squared()>2: continue
		for n in chunks[k].get_children():
			var d:Vector3=n.position-c.xyz(p)
			# Leave nearby trunks visible so the player can see what blocks the path.
			n.visible=not (d.z>1.15 and d.z<7 and absf(d.x)<2 and d.y>1.2)
