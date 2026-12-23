extends Node

func _ready()->void:
	SaveManager.reset()
	SaveManager.set_flag("south_demo",true)
	SaveManager.set_stage("MQ_02_BLIND_LIGHTHOUSE",4)
	var game=preload("res://scenes/HD2D_South.tscn").instantiate()
	add_child(game)
	game.set_process(false)
	var terrain=game.coast.atlas
	var ok:=true
	for line in terrain.TUNNELS:
		var missed:=0
		for p in line:
			if not game.walkable(p) or terrain.sample(p).b8!=200: missed+=1
		print("TUNNEL ",line.size()," missed ",missed)
		if missed!=0: ok=false
	for bridge in terrain.bridges:
		if terrain.sample(bridge[0]).b8!=250: ok=false
		for side in [-1,1]:
			var rail:Vector2=bridge[0]+bridge[1].orthogonal()*side*1.58
			if terrain.can_walk(rail) or not game.walkable(game.restore_bank(rail)): ok=false
		for i in range(-6,7):
			if not game.walkable(bridge[0]+bridge[1]*i): ok=false
	print("BRIDGES ",terrain.bridges.size())
	if terrain.bridges.size()<6: ok=false
	for p in [Vector2(190,131),Vector2(-73,340),Vector2(172,385),Vector2(444,818)]:
		terrain.update(p)
		if not game.walkable(p): ok=false
		if terrain.chunks.size()>25: ok=false
	for i in 3:
		var npc=game.people[i]
		if npc.pixel_size>.0351 or npc.billboard!=game.hero.billboard: ok=false
	print("ATLAS PASS" if ok else "ATLAS FAIL")
	get_tree().quit(0 if ok else 1)
