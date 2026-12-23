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
	host = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(host)
	for i in 8: await get_tree().process_frame
	var zr: Dictionary = host.get("_zone_roots")
	var zone_of := {}
	for z in zr: zone_of[zr[z].get_instance_id()] = z
	_walk(host, "", "", zone_of)
	var f := FileAccess.open(out_dir + "/world.bin", FileAccess.WRITE)
	f.store_buffer(bin); f.close()
	var j := {"meshes": mesh_list, "materials": mat_list, "nodes": nodes, "zones": host.get("ZONE_OFFSETS").keys()}
	var offs := {}
	for z in host.get("ZONE_OFFSETS"): var v: Vector3 = host.get("ZONE_OFFSETS")[z]; offs[z] = [v.x, v.y, v.z]
	j["zone_offsets"] = offs
	f = FileAccess.open(out_dir + "/world.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(j)); f.close()
	print("BAKE nodes=", nodes.size(), " meshes=", mesh_list.size(), " mats=", mat_list.size(), " bin=", bin.size())
	get_tree().quit()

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
	if t is GradientTexture1D or t is GradientTexture2D or t is NoiseTexture2D: return {"gen": t.get_class()}
	if t is ImageTexture:
		# ảnh tạo bằng code: lưu PNG riêng
		var key := "gen/%d.png" % t.get_instance_id()
		var img: Image = t.get_image()
		if img:
			DirAccess.make_dir_recursive_absolute(out_dir + "/gen")
			img.save_png(out_dir + "/" + key)
			return key
	return {"cls": t.get_class()}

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
	if n is Node3D and not is_zone_root and n != host and String(n.name) != "PeacehavenValley" and not (n as Node3D).visible: hid = true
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
	elif n is CollisionShape3D and n.shape and not n.disabled:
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
