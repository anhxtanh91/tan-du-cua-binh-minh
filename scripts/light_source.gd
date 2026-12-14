extends Node2D
## Nguồn sáng 2D. Thuộc nhóm "reveal_lights": làm lộ diện Bóng Ma Không Mặt.

static var _tex: GradientTexture2D

var radius := 48.0
var color := Color(1.0, 0.8, 0.55)
var base_energy := 1.0
var lifetime := -1.0       # < 0: vĩnh viễn
var night_only := true     # chỉ sáng khi trời tối
var flicker := 0.0
var _age := 0.0
var light: PointLight2D


static func texture() -> GradientTexture2D:
	if _tex == null:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1))
		g.set_color(1, Color(1, 1, 1, 0))
		g.add_point(0.55, Color(1, 1, 1, 0.75))
		_tex = GradientTexture2D.new()
		_tex.gradient = g
		_tex.fill = GradientTexture2D.FILL_RADIAL
		_tex.fill_from = Vector2(0.5, 0.5)
		_tex.fill_to = Vector2(1.0, 0.5)
		_tex.width = 128
		_tex.height = 128
	return _tex


func _ready() -> void:
	add_to_group("reveal_lights")
	light = PointLight2D.new()
	light.texture = texture()
	light.texture_scale = radius * 2.0 / 128.0
	light.color = color
	light.energy = base_energy
	add_child(light)
	_update(0.0)


func _process(delta: float) -> void:
	_update(delta)


func _update(delta: float) -> void:
	_age += delta
	var e := base_energy
	if night_only:
		e *= GS.darkness()
	if lifetime > 0.0:
		var left := lifetime - _age
		if left <= 0.0:
			queue_free()
			return
		e *= clampf(left / 0.6, 0.0, 1.0)
	if flicker > 0.0:
		e *= 1.0 + sin(_age * 17.0) * flicker * 0.5 + sin(_age * 7.3) * flicker * 0.5
	light.energy = e


func is_active() -> bool:
	return light != null and light.energy > 0.15


func reveals(p: Vector2) -> bool:
	return is_active() and global_position.distance_to(p) <= radius * 0.9
