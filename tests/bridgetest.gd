extends Node
## Đi qua từng cầu trong rừng và thử bước ra mép cầu. -- xvfb-run ... res://tests/bridgetest.tscn
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func _free(from: Vector3, motion: Vector3) -> bool:
	var tr := Transform3D(Basis(), from)
	return not sc._player.test_move(tr, motion)

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true
	sc._lyra_intro_done = true
	sc._woke_moved = true
	sc._set_kael_in_bed(false)
	var zo: Vector3 = sc.ZONE_OFFSETS["woods"]
	sc._enter_zone("woods", Vector3(0.0, 0.05, 0.0), false)
	await wait(1.0)
	var bridges: Array = sc._zone_refs["woods"]["bridges"]
	var bad := 0
	var bi := 0
	for br in bridges:
		var bp: Vector2 = br["pos"]
		var bd: Vector2 = br["dir"]
		var half: float = float(br["len"]) * 0.5 + 1.5
		# 1) đi dọc tim cầu, 3 làn: giữa và lệch 0.6 m hai bên
		for lane in [0.0, -0.6, 0.6]:
			var nrm: Vector2 = Vector2(-bd.y, bd.x)
			var t := -half
			var stuck_at := []
			while t < half:
				var p: Vector2 = bp + bd * t + nrm * lane
				var mv: Vector2 = bd * 0.2
				if not _free(zo + Vector3(p.x, 0.32, p.y), Vector3(mv.x, 0.0, mv.y)):
					stuck_at.append(snappedf(t, 0.1))
					if stuck_at.size() == 1:
						var col := KinematicCollision3D.new()
						sc._player.test_move(Transform3D(Basis(), zo + Vector3(p.x, 0.06, p.y)), Vector3(mv.x, 0.0, mv.y), col)
						if col.get_collision_count() > 0:
							var o = col.get_collider()
							print("   hit ", o.get_path() if o else "?", " at ", col.get_position() - zo, " len=", br["len"], " pos=", bp, " dir=", bd)
				t += 0.2
			print("BRIDGE ", bi, " lane ", lane, " blocked_at=", stuck_at)
			if not stuck_at.is_empty(): bad += 1
		# 2) từ giữa cầu bước ngang ra mép: phải bị chặn trong khoảng 1.6 m
		for sgn in [-1.0, 1.0]:
			for along in [-2.0, 0.0, 2.0]:
				var nrm2: Vector2 = Vector2(-bd.y, bd.x) * sgn
				var p0: Vector2 = bp + bd * along
				var dist := 0.0
				while dist < 4.0:
					var q: Vector2 = p0 + nrm2 * dist
					if not _free(zo + Vector3(q.x, 0.32, q.y), Vector3(nrm2.x, 0.0, nrm2.y) * 0.2):
						break
					dist += 0.2
				print("BRIDGE ", bi, " side ", sgn, " along ", along, " stops_at=", snappedf(dist, 0.1))
				if dist > 1.7: bad += 1
		bi += 1
	# 3) dọc bờ khe: không đứng được trong bán kính 4.6 m quanh tim suối (trừ mặt cầu)
	var WB = load("res://scripts/hd2d/woods_big.gd")
	var stream: PackedVector2Array = WB.smooth(WB.STREAM, 0.8)
	var q := PhysicsShapeQueryParameters3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.24
	cap.height = 1.35
	q.shape = cap
	q.exclude = [sc._player.get_rid()]
	var space = sc._player.get_world_3d().direct_space_state
	var holes := 0
	for i in range(0, stream.size() - 1):
		var a: Vector2 = stream[i]
		var d: Vector2 = (stream[i + 1] - a).normalized()
		var n := Vector2(-d.y, d.x)
		for off in [1.0, 2.0, 3.0, 3.8, 4.4, -1.0, -2.0, -3.0, -3.8, -4.4]:
			var p: Vector2 = a + n * off
			if WB.dist_to_line(p, stream) > 4.6:
				continue
			var on_deck := false
			for br in bridges:
				var rel: Vector2 = p - (br["pos"] as Vector2)
				if absf(rel.dot(br["dir"])) < float(br["len"]) * 0.5 + 0.3 and absf(rel.cross(br["dir"])) < 1.6:
					on_deck = true
			if on_deck:
				continue
			q.transform = Transform3D(Basis(), zo + Vector3(p.x, 0.06 + 0.675 + 0.05, p.y))
			if space.intersect_shape(q, 1).is_empty():
				holes += 1
				if holes < 12: print("HOLE at ", p)
	print("HOLES ", holes)
	# 4) chiều cao đứng trên mặt cầu (chân không bị ván che)
	for br in bridges:
		var ys := []
		for t in [-0.5, -0.25, 0.0, 0.25, 0.5]:
			var p: Vector2 = (br["pos"] as Vector2) + (br["dir"] as Vector2) * float(br["len"]) * t
			sc._player.global_position = zo + Vector3(p.x, 0.6, p.y)
			sc._player.move_and_collide(Vector3(0.0, -1.0, 0.0))
			ys.append(snappedf(sc._player.global_position.y - zo.y, 0.01))
		print("DECK_Y ", ys)
	print("BRIDGETEST bad=", bad)
	if "--shots" in OS.get_cmdline_user_args():
		bi = 0
		for br in bridges:
			var bp: Vector2 = br["pos"]
			var bd: Vector2 = br["dir"]
			var e: Vector2 = bp - bd * 0.3
			sc._player.position = zo + Vector3(e.x, 0.6, e.y)
			await wait(2.5)
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("res://tests/shots/bridge_%d.png" % bi)
			print("SHOT ", bi, " kael=", sc._player.global_position - zo, " want=", e, " cam=", sc._cam.global_position - zo)
			bi += 1
		# bao lúa ở xe hàng lật
		sc._enter_zone("wagon", Vector3(2.4, 0.05, 3.4), false)
		await wait(1.5)
		for n in sc.find_children("*", "Label3D", true, false): n.visible = false
		sc._hud.visible = false
		sc._cinematic_lock = true
		sc._cam_target = sc.ZONE_OFFSETS["wagon"] + Vector3(-0.6, 0.3, 1.3) if "wagon" in sc.ZONE_OFFSETS else sc._player.position + Vector3(-3.0, 0.3, -2.0)
		sc._cam_offset = Vector3(0.0, 1.8, 3.4)
		sc._cam_look_add = Vector3.ZERO
		sc._cam.position = sc._cam_target + sc._cam_offset
		await wait(2.0)
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("res://tests/shots/sacks.png")
	get_tree().quit()
