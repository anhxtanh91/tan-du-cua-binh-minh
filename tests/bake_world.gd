extends Node
## Xuất toàn bộ thế giới Chương 1 (đã dựng bằng code) ra world.json + world.bin cho bản three.js.
## Chạy: godot --headless --path . res://tests/bake_world.tscn -- --out=/tmp/bake

var out_dir := "/tmp/bake"
var bin: PackedByteArray = PackedByteArray()
var meshes := {}      # mesh instance_id -> index
var mesh_list := []
var mats := {}
var mat_list := []
var nodes := []
var host: Node

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--out="): out_dir = a.substr(6)
	# Bản con bỏ cảnh mở đầu: chụp trạng thái ngay sau khi dựng xong thế giới
	var gd := GDScript.new()
	gd.source_code = "extends \"res://scripts/hd2d/peacehaven_3d.gd\"\nfunc _start_chapter1_opening() -> void:\n\tpass\n"
	gd.reload()
	SaveManager.reset()
	load("res://scripts/hd2d/haldor.gd").creek_end = 76.0
	host = Node3D.new()
	host.set_script(gd)
	add_child(host)
	host.set_physics_process(false)
	host.set_process(false)
	await get_tree().process_frame
	_snapshot()
	var zr: Dictionary = host.get("_zone_roots")
	var zone_of := {}
	for z in zr: zone_of[zr[z].get_instance_id()] = z
	_walk(host, "", "", zone_of)
	var f := FileAccess.open(out_dir + "/world.bin", FileAccess.WRITE)
	f.store_buffer(bin); f.close()
	var j := {"meshes": mesh_list, "materials": mat_list, "nodes": nodes, "zones": host.get("ZONE_OFFSETS").keys(),
		"snap": {"objects": snap_objs, "refs": snap_refs, "live": snap_live}}
	# đường viền tầng đất + bậc thang của làng, và mạng đường đi của dân làng
	var vl = load("res://scripts/hd2d/village_levels.gd")
	vl._ensure()
	j["levels"] = {"outlines": vl._outlines.map(func(p): return Array(_flat2(p))), "stairs": vl._stair_info.map(func(a): return a.map(func(x): return _val(x)))}
	var g: AStar3D = host.get("_village_graph")
	var pts := []; var links := []
	for id in g.get_point_ids():
		pts.append([id, _val(g.get_point_position(id))])
		for o in g.get_point_connections(id):
			if o > id: links.append([id, o])
	j["graph"] = {"pts": pts, "links": links}
	var offs := {}
	for z in host.get("ZONE_OFFSETS"): var v: Vector3 = host.get("ZONE_OFFSETS")[z]; offs[z] = [v.x, v.y, v.z]
	j["zone_offsets"] = offs
	f = FileAccess.open(out_dir + "/world.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(j)); f.close()
	print("BAKE nodes=", nodes.size(), " meshes=", mesh_list.size(), " mats=", mat_list.size(), " bin=", bin.size())
	get_tree().quit()

# ------------------------------------------------------------------ ảnh chụp trạng thái logic
# Mọi biến của các script (host, nhiệm vụ, quái...) được chép thành JSON; nút 3D mà logic cầm trong tay
# trở thành "nút sống" (snap_live) để bản three.js điều khiển được.
const SNAP_SKIP := ["_tree_grid", "_rock_grid", "_street_lights", "_air_layers", "_land", "_local_trees", "_local_rocks", "_bokeh", "_hud",
	"_fade_rect", "_flash_rect", "_dof_mat", "_world_env", "_sun", "_cam", "_sfx", "_player", "_player_spr", "_night_glow", "_grass", "_areas", "_village_graph", "_wither_mats", "_sway_variants", "_shard_meshes", "_leaf_fall"]
var snap_objs := []     # {script, vars}
var snap_refs := []     # dict/mảng dùng chung: giữ nguyên danh tính
var snap_live := []     # nút sống
var obj_ids := {}
var live_ids := {}      # instance_id -> chỉ số trong snap_live
var live_nodes := []
var ref_seen := {}      # khoá thô -> [[giá trị, chỉ số]]

func _snapshot() -> void:
	_obj(host)
	var i := 0
	while i < live_nodes.size():   # con của nút sống cũng sống
		var n: Node = live_nodes[i]
		if not (n.get_parent() == host and String(n.name).begins_with("Zone_")) and n != host:
			for c in n.get_children():
				if c is Node3D or c is AudioStreamPlayer: _live(c)
		i += 1
	for k in live_nodes.size(): snap_live[k] = _live_desc(live_nodes[k])
	print("SNAP objs=", snap_objs.size(), " refs=", snap_refs.size(), " live=", snap_live.size())

func _live(n: Node) -> int:
	var id := n.get_instance_id()
	if live_ids.has(id): return live_ids[id]
	live_ids[id] = live_nodes.size()
	live_nodes.append(n); snap_live.append(null)
	return live_ids[id]

func _live_desc(n: Node) -> Dictionary:
	var d := {"cls": n.get_class(), "name": String(n.name)}
	var up := n.get_parent()
	if live_ids.has(up.get_instance_id()): d["up"] = live_ids[up.get_instance_id()]
	elif up != host:
		d["upname"] = String(host.get_path_to(up))
	if n is Node3D:
		var par := up as Node3D
		var t: Transform3D = n.transform if d.has("up") or up == host else host.global_transform.affine_inverse() * n.global_transform
		var r := t.basis.get_euler(); var sc := t.basis.get_scale()
		d["pos"] = _val(t.origin); d["rot"] = _val(r); d["scale"] = _val(sc); d["vis"] = n.visible
	if n is Sprite3D:
		var s: Sprite3D = n
		d["s"] = {"tex": _tex(s.texture), "hf": s.hframes, "vf": s.vframes, "fr": s.frame, "px": s.pixel_size, "off": _val(s.offset), "flip": s.flip_h, "bb": s.billboard,
			"mod": _val(s.modulate), "shaded": s.shaded, "alpha": s.alpha_cut, "centered": s.centered, "nodepth": s.no_depth_test, "prio": s.render_priority, "mo": _mat(s.material_override),
			"shadow": s.cast_shadow, "ds": s.double_sided, "rgn": [s.region_rect.position.x, s.region_rect.position.y, s.region_rect.size.x, s.region_rect.size.y] if s.region_enabled else null}
	elif n is Label3D:
		var l: Label3D = n
		d["l"] = {"text": l.text, "px": l.pixel_size, "fs": l.font_size, "os": l.outline_size, "mod": _val(l.modulate), "omod": _val(l.outline_modulate), "nodepth": l.no_depth_test, "prio": l.render_priority, "w": l.width, "bb": l.billboard}
	elif n is MeshInstance3D and n.mesh:
		d["m"] = {"mesh": _mesh(n.mesh), "mo": _mat(n.material_override), "shadow": n.cast_shadow}
		if n.mesh is PlaneMesh or n.mesh is QuadMesh: d["m"]["size"] = _val(n.mesh.size)
	elif n is OmniLight3D:
		d["o"] = {"col": _val(n.light_color), "e": n.light_energy, "r": n.omni_range, "att": n.omni_attenuation}
	elif n is CollisionShape3D: d["off"] = n.disabled
	if n.process_mode == Node.PROCESS_MODE_DISABLED: d["pm"] = 0
	var gs := []
	for g in n.get_groups(): if not String(g).begins_with("_"): gs.append(String(g))
	if gs.size(): d["groups"] = gs
	var metas := {}
	for k in n.get_meta_list(): metas[k] = _ser(n.get_meta(k))
	if metas.size(): d["meta"] = metas
	if n.get_script() != null and n != host: d["obj"] = _obj(n)
	return d

func _obj(o: Object) -> int:
	var id := o.get_instance_id()
	if obj_ids.has(id): return obj_ids[id]
	var ix := snap_objs.size()
	obj_ids[id] = ix
	var d := {"script": "peacehaven_3d" if o == host else o.get_script().resource_path.get_file().get_basename()}
	if o is Node and o != host: d["live"] = _live(o)
	snap_objs.append(d)
	var vs := {}
	for p in o.get_property_list():
		if not (p.usage & PROPERTY_USAGE_SCRIPT_VARIABLE): continue
		if o == host and p.name in SNAP_SKIP or p.name in ["_wither_mats", "_sway_variants", "_leaf_fall"]: continue
		vs[p.name] = _ser(o.get(p.name))
	d["vars"] = vs
	var cons := []
	for s in o.get_script().get_script_signal_list():
		for c in o.get_signal_connection_list(s.name):
			var cb: Callable = c.callable
			if cb.get_object() != null and cb.is_custom() == false: cons.append([s.name, _ser(cb.get_object()), String(cb.get_method())])
			else: cons.append([s.name, null, "lambda"])
	if cons.size(): d["signals"] = cons
	return ix

func _ref(v, key: String) -> Array:   # [đã có?, chỉ số]
	if not ref_seen.has(key): ref_seen[key] = []
	for e in ref_seen[key]:
		if is_same(e[0], v): return [true, e[1]]
	ref_seen[key].append([v, snap_refs.size()])
	snap_refs.append(null)
	return [false, snap_refs.size() - 1]

func _ser(v) -> Variant:
	match typeof(v):
		TYPE_NIL, TYPE_BOOL, TYPE_INT, TYPE_STRING: return v
		TYPE_FLOAT: return v if is_finite(v) else {"$inf": 1 if v > 0 else -1}
		TYPE_STRING_NAME, TYPE_NODE_PATH: return String(v)
		TYPE_VECTOR2: return {"$v2": [clampf(v.x, -1e30, 1e30), clampf(v.y, -1e30, 1e30)]}
		TYPE_VECTOR2I: return {"$v2": [clampf(v.x, -1e30, 1e30), clampf(v.y, -1e30, 1e30)]}
		TYPE_VECTOR3: return {"$v3": [v.x, v.y, v.z]}
		TYPE_COLOR: return {"$c": [v.r, v.g, v.b, v.a]}
		TYPE_RECT2, TYPE_RECT2I: return {"$r": [v.position.x, v.position.y, v.size.x, v.size.y]}
		TYPE_PACKED_VECTOR2_ARRAY, TYPE_PACKED_VECTOR3_ARRAY, TYPE_PACKED_FLOAT32_ARRAY, TYPE_PACKED_INT32_ARRAY, TYPE_PACKED_STRING_ARRAY:
			var out := []
			for x in v: out.append(_ser(x))
			return out
		TYPE_ARRAY:
			var r := _ref(v, "a%d%s" % [v.size(), type_string(typeof(v[0])) if v.size() else ""])
			if not r[0]:
				var out := []
				for x in v: out.append(_ser(x))
				snap_refs[r[1]] = out
			return {"$a": r[1]}
		TYPE_DICTIONARY:
			var r := _ref(v, "d" + str(v.keys()).left(400))
			if not r[0]:
				var out := []
				for k in v: out.append([_ser(k), _ser(v[k])])
				snap_refs[r[1]] = {"d": out}
			return {"$d": r[1]}
		TYPE_CALLABLE:
			if v.is_custom() or v.get_object() == null: print("SNAP bỏ callable ", v); return null
			return {"$cb": [_ser(v.get_object()), String(v.get_method())]}
		TYPE_OBJECT:
			if v == null or not is_instance_valid(v): return null
			if v is Node:
				if v is CanvasItem or v is CanvasLayer: return null
				if v == host: return {"$o": 0}
				var li := _live(v)
				if v.get_script() != null: return {"$o": _obj(v)}
				return {"$n": li}
			if v is Texture2D: return {"$t": _tex(v)}
			if v is Material: return {"$m": _mat(v)}
			if v is Mesh: return {"$mesh": _mesh(v)}
			if v is GDScript: return {"$script": v.resource_path.get_file().get_basename()}
			if v.get_script() != null: return {"$o": _obj(v)}
			print("SNAP bỏ object ", v.get_class())
			return null
	print("SNAP bỏ kiểu ", type_string(typeof(v)))
	return null

func _buf(arr) -> Array:
	var off := bin.size()
	var b: PackedByteArray
	if arr is PackedVector3Array: b = PackedFloat32Array(_flat3(arr)).to_byte_array()
	elif arr is PackedVector2Array: b = PackedFloat32Array(_flat2(arr)).to_byte_array()
	elif arr is PackedColorArray: b = PackedFloat32Array(_flatc(arr)).to_byte_array()
	elif arr is PackedInt32Array: b = arr.to_byte_array()
	elif arr is PackedFloat32Array: b = arr.to_byte_array()
	bin.append_array(b)
	return [off, b.size()]

func _flat3(a: PackedVector3Array) -> PackedFloat32Array:
	var r := PackedFloat32Array(); r.resize(a.size() * 3)
	for i in a.size(): r[i*3] = a[i].x; r[i*3+1] = a[i].y; r[i*3+2] = a[i].z
	return r
func _flat2(a: PackedVector2Array) -> PackedFloat32Array:
	var r := PackedFloat32Array(); r.resize(a.size() * 2)
	for i in a.size(): r[i*2] = a[i].x; r[i*2+1] = a[i].y
	return r
func _flatc(a: PackedColorArray) -> PackedFloat32Array:
	var r := PackedFloat32Array(); r.resize(a.size() * 4)
	for i in a.size(): r[i*4] = a[i].r; r[i*4+1] = a[i].g; r[i*4+2] = a[i].b; r[i*4+3] = a[i].a
	return r

func _tex(t) -> Variant:
	if t == null: return null
	if t is Texture2D and t.resource_path != "": return t.resource_path.replace("res://assets/", "")
	if t is AtlasTexture and t.atlas: return {"atlas": _tex(t.atlas), "region": [t.region.position.x, t.region.position.y, t.region.size.x, t.region.size.y]}
	if t is GradientTexture1D or t is NoiseTexture2D: return {"gen": t.get_class()}
	if t is ImageTexture or t is GradientTexture2D:
		# ảnh tạo bằng code: lưu PNG riêng
		var img: Image = _gradient(t) if t is GradientTexture2D else t.get_image()
		if img:
			if img.is_compressed(): img.decompress()
			# tên theo nội dung để lần nướng sau không đổi tên file vô cớ
			var key := "gen/%08x%08x.png" % [hash(img.get_data()), hash([img.get_size(), img.get_format()])]
			DirAccess.make_dir_recursive_absolute(out_dir + "/gen")
			img.save_png(out_dir + "/" + key)
			return key
	return {"cls": t.get_class()}

## GradientTexture2D chỉ vẽ ảnh ở khung hình sau, nên tự tính ngay tại đây.
func _gradient(t: GradientTexture2D) -> Image:
	var img := Image.create(t.width, t.height, false, Image.FORMAT_RGBA8)
	var axis := t.fill_to - t.fill_from
	for y in t.height:
		for x in t.width:
			var p := Vector2((x + 0.5) / t.width, (y + 0.5) / t.height) - t.fill_from
			var k := p.length() / axis.length() if t.fill == GradientTexture2D.FILL_RADIAL else p.dot(axis) / axis.length_squared()
			img.set_pixel(x, y, t.gradient.sample(clampf(k, 0.0, 1.0)))
	return img

func _val(v) -> Variant:
	match typeof(v):
		TYPE_COLOR: return [v.r, v.g, v.b, v.a]
		TYPE_VECTOR2: return [v.x, v.y]
		TYPE_VECTOR3: return [v.x, v.y, v.z]
		TYPE_VECTOR4: return [v.x, v.y, v.z, v.w]
		TYPE_OBJECT: return _tex(v) if v is Texture else null
		TYPE_PACKED_VECTOR2_ARRAY: return _flat2(v)
		TYPE_PACKED_FLOAT32_ARRAY: return Array(v)
		TYPE_ARRAY: return v.map(func(x): return _val(x))
	return v

func _mat(m: Material) -> int:
	if m == null: return -1
	var id := m.get_instance_id()
	if mats.has(id): return mats[id]
	var d := {"cls": m.get_class()}
	if m is StandardMaterial3D or m is ORMMaterial3D:
		var s: BaseMaterial3D = m
		d.merge({"color": _val(s.albedo_color), "tex": _tex(s.albedo_texture), "uv1_scale": _val(s.uv1_scale), "uv1_offset": _val(s.uv1_offset),
			"uv1_triplanar": s.uv1_triplanar, "transparency": s.transparency, "alpha_scissor": s.alpha_scissor_threshold, "cull": s.cull_mode,
			"unshaded": s.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED, "vcolor": s.vertex_color_use_as_albedo,
			"emission": _val(s.emission) if s.emission_enabled else null, "emission_energy": s.emission_energy_multiplier,
			"emission_tex": _tex(s.emission_texture) if s.emission_enabled else null, "filter": s.texture_filter, "blend": s.blend_mode,
			"billboard": s.billboard_mode, "no_depth": s.no_depth_test, "depth_draw": s.depth_draw_mode, "rough": s.roughness, "metal": s.metallic,
			"render_priority": s.render_priority, "fixed_size": s.fixed_size,
			"normal_tex": _tex(s.normal_texture) if s.normal_enabled else null, "normal_scale": s.normal_scale, "spec": s.metallic_specular,
			"rim": s.rim if s.rim_enabled else null, "backlight": _val(s.backlight) if s.backlight_enabled else null})
	elif m is ShaderMaterial:
		var sm: ShaderMaterial = m
		d["shader"] = sm.shader.resource_path.get_file() if sm.shader and sm.shader.resource_path != "" else ("inline:%d" % sm.shader.get_instance_id() if sm.shader else "")
		if sm.shader and sm.shader.resource_path == "": d["code"] = sm.shader.code
		var ps := {}
		if sm.shader:
			for u in sm.shader.get_shader_uniform_list():
				ps[u.name] = _val(sm.get_shader_parameter(u.name))
		d["params"] = ps
		d["render_priority"] = sm.render_priority
	if m.next_pass: d["next_pass"] = _mat(m.next_pass)
	mats[id] = mat_list.size()
	mat_list.append(d)
	return mats[id]

func _mesh(m: Mesh) -> int:
	if m == null: return -1
	var id := m.get_instance_id()
	if meshes.has(id): return meshes[id]
	var surfs := []
	for s in m.get_surface_count():
		var a: Array = m.surface_get_arrays(s)
		var sd := {"prim": m.surface_get_primitive_type(s) if m is ArrayMesh else Mesh.PRIMITIVE_TRIANGLES, "mat": _mat(m.surface_get_material(s))}
		if a[Mesh.ARRAY_VERTEX] != null: sd["pos"] = _buf(a[Mesh.ARRAY_VERTEX])
		if a[Mesh.ARRAY_NORMAL] != null and a[Mesh.ARRAY_NORMAL].size() > 0: sd["nrm"] = _buf(a[Mesh.ARRAY_NORMAL])
		if a[Mesh.ARRAY_TEX_UV] != null and a[Mesh.ARRAY_TEX_UV].size() > 0: sd["uv"] = _buf(a[Mesh.ARRAY_TEX_UV])
		if a[Mesh.ARRAY_TEX_UV2] != null and a[Mesh.ARRAY_TEX_UV2].size() > 0: sd["uv2"] = _buf(a[Mesh.ARRAY_TEX_UV2])
		if a[Mesh.ARRAY_COLOR] != null and a[Mesh.ARRAY_COLOR].size() > 0: sd["col"] = _buf(a[Mesh.ARRAY_COLOR])
		if a[Mesh.ARRAY_INDEX] != null and a[Mesh.ARRAY_INDEX].size() > 0: sd["idx"] = _buf(a[Mesh.ARRAY_INDEX])
		surfs.append(sd)
	var md := {"surfs": surfs, "cls": m.get_class()}
	if m is PrimitiveMesh: md["flip"] = (m as PrimitiveMesh).flip_faces
	meshes[id] = mesh_list.size()
	mesh_list.append(md)
	return meshes[id]

func _xf(n: Node3D) -> Array:
	var t: Transform3D = n.global_transform
	return [t.basis.x.x, t.basis.x.y, t.basis.x.z, t.basis.y.x, t.basis.y.y, t.basis.y.z, t.basis.z.x, t.basis.z.y, t.basis.z.z, t.origin.x, t.origin.y, t.origin.z]

func _walk(n: Node, zone: String, actor: String, zone_of: Dictionary, hid := false) -> void:
	var is_zone_root := zone_of.has(n.get_instance_id())
	if is_zone_root: zone = zone_of[n.get_instance_id()]
	# ẩn thật (không tính việc cả vùng đang tắt vì cảnh mở đầu ở trong phòng)
	if n is Node3D and not is_zone_root and n != host and String(n.name) != "PeacehavenValley" and not (n as Node3D).visible and not live_ids.has(n.get_instance_id()): hid = true
	if n != host and n.get_script() != null and actor == "":
		actor = n.get_script().resource_path.get_file()
	if n is CanvasItem or n is CanvasLayer: return
	var d := {}
	if n is MeshInstance3D and n.mesh:
		var mi: MeshInstance3D = n
		var ov := []
		for s in mi.get_surface_override_material_count(): ov.append(_mat(mi.get_surface_override_material(s)))
		d = {"t": "mesh", "mesh": _mesh(mi.mesh), "mo": _mat(mi.material_override), "so": ov, "shadow": mi.cast_shadow, "tr": mi.transparency}
	elif n is MultiMeshInstance3D and n.multimesh:
		var mm: MultiMesh = n.multimesh
		var xs := PackedFloat32Array()
		for i in mm.visible_instance_count if mm.visible_instance_count >= 0 else mm.instance_count:
			var t := mm.get_instance_transform(i)
			xs.append_array([t.basis.x.x, t.basis.x.y, t.basis.x.z, t.basis.y.x, t.basis.y.y, t.basis.y.z, t.basis.z.x, t.basis.z.y, t.basis.z.z, t.origin.x, t.origin.y, t.origin.z])
		d = {"t": "multi", "mesh": _mesh(mm.mesh), "mo": _mat(n.material_override), "xs": _buf(xs), "shadow": n.cast_shadow}
		if mm.use_colors:
			var cs := PackedColorArray()
			for i in mm.instance_count: cs.append(mm.get_instance_color(i))
			d["cols"] = _buf(cs)
	elif n is Sprite3D and n.texture:
		var s: Sprite3D = n
		d = {"t": "sprite", "tex": _tex(s.texture), "hf": s.hframes, "vf": s.vframes, "fr": s.frame, "px": s.pixel_size, "off": _val(s.offset),
			"flip": s.flip_h, "flipv": s.flip_v, "bb": s.billboard, "mod": _val(s.modulate), "shaded": s.shaded, "alpha": s.alpha_cut, "ds": s.double_sided,
			"centered": s.centered, "rgn": [s.region_rect.position.x, s.region_rect.position.y, s.region_rect.size.x, s.region_rect.size.y] if s.region_enabled else null,
			"mo": _mat(s.material_override), "shadow": s.cast_shadow, "tr": s.transparency, "fixed": s.fixed_size, "nodepth": s.no_depth_test, "prio": s.render_priority}
	elif n is OmniLight3D:
		var l: OmniLight3D = n
		d = {"t": "omni", "col": _val(l.light_color), "e": l.light_energy, "r": l.omni_range, "att": l.omni_attenuation, "sh": l.shadow_enabled}
	elif n is CollisionShape3D and n.shape and (not n.disabled or live_ids.has(n.get_instance_id())):
		var sh: Shape3D = n.shape
		var body := n.get_parent()
		d = {"t": "col", "body": body.get_class(), "layer": body.collision_layer if body is CollisionObject3D else 0}
		if sh is BoxShape3D: d["box"] = _val(sh.size)
		elif sh is CylinderShape3D: d["cyl"] = [sh.radius, sh.height]
		elif sh is CapsuleShape3D: d["cap"] = [sh.radius, sh.height]
		elif sh is SphereShape3D: d["sph"] = sh.radius
		elif sh is ConcavePolygonShape3D: d["faces"] = _buf(sh.get_faces())
		elif sh is ConvexPolygonShape3D: d["convex"] = _buf(sh.points)
		elif sh is WorldBoundaryShape3D: d["plane"] = true
		elif sh is HeightMapShape3D: d["hmap"] = [sh.map_width, sh.map_depth, Array(sh.map_data)]
		else: d["shape"] = sh.get_class()
	if not d.is_empty():
		if live_ids.has(n.get_instance_id()): d["live"] = live_ids[n.get_instance_id()]
		else:
			var up := n.get_parent()
			while up != null and up != host:
				if live_ids.has(up.get_instance_id()): d["owner"] = live_ids[up.get_instance_id()]; break
				up = up.get_parent()
		d["name"] = String(n.name)
		d["path"] = String(host.get_path_to(n))
		d["xf"] = _xf(n)
		d["zone"] = zone
		if hid: d["hidden"] = true
		if actor != "": d["actor"] = actor
		var gs := []
		for g in n.get_groups(): if not String(g).begins_with("_"): gs.append(String(g))
		if gs.size(): d["groups"] = gs
		var metas := {}
		for k in n.get_meta_list(): metas[k] = _val(n.get_meta(k))
		if metas.size(): d["meta"] = metas
		nodes.append(d)
	for c in n.get_children(): _walk(c, zone, actor, zone_of, hid)
