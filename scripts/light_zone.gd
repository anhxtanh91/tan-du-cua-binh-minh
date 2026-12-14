extends Node2D
## Vùng sáng trên mặt đất (PointLight2D + Area2D thuộc layer LightSource).
## Dùng cho vệt sáng của Nhát Chém Tàn Dư và đuốc.

const L := preload("res://scripts/layers.gd")
const LIGHT := preload("res://scripts/light_source.gd")

var radius := 28.0
var color := Color(1.0, 0.9, 0.6)
var energy := 1.0
var lifetime := 3.0
var night_only := false
var flicker := 0.0
var light: Node2D
var area: Area2D


func _ready() -> void:
	light = LIGHT.new()
	light.radius = radius
	light.color = color
	light.base_energy = energy
	light.lifetime = lifetime
	light.night_only = night_only
	light.flicker = flicker
	add_child(light)
	area = Area2D.new()
	area.collision_layer = L.LIGHT_SOURCE
	area.collision_mask = 0
	area.monitoring = false
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = radius * 0.8
	cs.shape = c
	area.add_child(cs)
	add_child(area)
	if lifetime > 0.0:
		get_tree().create_timer(lifetime).timeout.connect(queue_free)
