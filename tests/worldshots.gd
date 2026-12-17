extends Node
## Chụp ảnh các vùng của thế giới mở: godot --path . -- --worldshots

const D := preload("res://scripts/world_data.gd")
const SPOTS := ["Rừng Dawnlight", "Kinh Đô Aurelia", "Trấn Dawnlight", "Thành Veritas", "Liên Minh Khaz-Rûn",
	"Bến Thuyền Gió", "Tháp Canh Bình Minh", "Bãi Đá Ngầm", "Đồi Windswept", "Rừng Blackmist", "Cảng Aethelport",
	"Đồng Hoang Triumph", "Tháp Canh Triumph", "Đồn Gác Vết Nứt", "Đầm Lầy Mist", "Phế Tích Battlefield",
	"Hang Hỏa Long Ignisvar", "Lối Vào Deadwood", "Rừng Deadwood", "Tháp Black Tower", "Làng Đá Xám"]


func _ready() -> void:
	_run()


func _run() -> void:
	await get_tree().create_timer(1.0).timeout
	var hud = GS.hud
	while hud.is_busy():
		hud._advance_dialog()
		await get_tree().process_frame
	hud.help_panel.visible = false
	var ow = GS.main.overworld
	var i := 0
	var roads_only := "--roads" in OS.get_cmdline_user_args()
	for name in ([] if roads_only else SPOTS):
		for pl in D.PLACES:
			if pl[0] == name:
				var p: Vector2 = pl[1]
				# điểm đi được gần nhất
				var best := p
				for r in range(0, 400, 16):
					var found := false
					for a in range(0, 16):
						var q: Vector2 = p + Vector2(cos(a * TAU / 16), sin(a * TAU / 16)) * r
						if not ow.is_blocked(q):
							best = q
							found = true
							break
					if found:
						break
				GS.player.global_position = best
				for k in range(40):
					await get_tree().process_frame
				await RenderingServer.frame_post_draw
				var img := get_viewport().get_texture().get_image()
				img.save_png("res://tests/shots/w%02d.png" % i)
				print("[WS] ", i, " ", name, " ", best, " now=", ow.current_place)
				i += 1
	var raws := [Vector2(2040, 808), Vector2(1000, 1420), Vector2(-40, 700)]
	if roads_only:   # một điểm cho mỗi vật liệu đường
		raws = [Vector2(7721, 3534)] if "--one" in OS.get_cmdline_user_args() else [Vector2(1320, 3928), Vector2(2328, 2696), Vector2(2152, 1048), Vector2(9176, 5336), Vector2(4840, 8104), Vector2(1656, 6056), Vector2(1100, 1700)]
	if "--junc" in OS.get_cmdline_user_args():
		raws = []
		for j in D.JUNCTIONS:
			if "--wide" in OS.get_cmdline_user_args() and j[1] != "market":
				continue
			raws.append(j[0] + Vector2(0, -150 if "--north" in OS.get_cmdline_user_args() else 60))
	if "--city" in OS.get_cmdline_user_args():
		raws = [Vector2(4728, 8720), Vector2(4728 - 300, 8720 - 40), Vector2(4728 + 330, 8720 + 60), Vector2(5030, 9180)]
	if "--wide" in OS.get_cmdline_user_args():
		for c in GS.player.get_children():
			if c is Camera2D:
				c.zoom *= 0.5
				c.position_smoothing_enabled = false
	for raw in raws:
		GS.player.global_position = raw
		for k in range(40):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("res://tests/shots/w%02d.png" % i)
		i += 1
	if "--prompt" in OS.get_cmdline_user_args():
		# nhãn [F] trên đầu người gần nhất
		var best: Node2D = null
		for n in get_tree().get_nodes_in_group("interactable") if get_tree().has_group("interactable") else []:
			pass
		var stack: Array = [get_tree().root]
		while not stack.is_empty():
			var n: Node = stack.pop_back()
			stack.append_array(n.get_children())
			if n is Node2D and n.has_method("interact_text") and n.is_visible_in_tree() and str(n.interact_text()).begins_with("Nói chuyện"):
				if best == null or n.global_position.distance_to(GS.player.global_position) < best.global_position.distance_to(GS.player.global_position):
					best = n
		if best != null:
			GS.player.global_position = best.global_position + Vector2(0, 16)
			for k in range(20):
				await get_tree().process_frame
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("res://tests/shots/wprompt.png")
	if "--map" in OS.get_cmdline_user_args():
		hud.world_map.visible = true
		for k in range(5):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("res://tests/shots/wmap.png")
	print("[WS] DONE")
	get_tree().quit()
