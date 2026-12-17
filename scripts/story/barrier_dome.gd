extends Node2D
## Vòm kết giới ánh sáng vàng nhạt bao trùm mái nhà Làng Peacehaven (Chương 1).
## integrity: 1.0 nguyên vẹn, 0.5 yếu (nhấp nháy), 0.0 sụp đổ (ẩn).

var rect := Rect2()
var integrity := 1.0
var _cr: ColorRect


func _ready() -> void:
	z_index = 40
	_cr = ColorRect.new()
	_cr.position = rect.position
	_cr.size = rect.size
	_cr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sh := Shader.new()
	sh.code = """shader_type canvas_item;
render_mode blend_add, unshaded;
uniform float strength = 1.0;
uniform float t = 0.0;
void fragment(){
	vec2 d = (UV - vec2(0.5)) * 2.0;
	float r = length(d);
	float rim = smoothstep(0.80, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
	float fill = (1.0 - smoothstep(0.0, 1.0, r)) * 0.05;
	float wave = 0.5 + 0.5 * sin(t * 1.3 + d.x * 6.0 + d.y * 4.0);
	float hex = step(0.92, fract((UV.x + UV.y * 0.6) * 40.0 + t * 0.1)) * 0.04 * smoothstep(0.4, 1.0, r);
	float a = (rim * (0.16 + 0.08 * wave) + fill + hex) * strength * step(r, 1.0);
	COLOR = vec4(1.0, 0.86, 0.45, a);
}"""
	var m := ShaderMaterial.new()
	m.shader = sh
	_cr.material = m
	add_child(_cr)


func _process(_delta: float) -> void:
	var t := Time.get_ticks_msec() / 1000.0
	var s := integrity * (0.55 + 0.45 * GS.darkness())
	if integrity < 0.99 and integrity > 0.0:
		s *= 0.55 + 0.45 * absf(sin(t * 2.3)) * (1.0 if fmod(t, 3.0) > 0.4 else 0.2)
	(_cr.material as ShaderMaterial).set_shader_parameter("strength", s)
	(_cr.material as ShaderMaterial).set_shader_parameter("t", t)
	visible = integrity > 0.01 and (GS.main == null or GS.main.story == null or GS.main.story.current_room == null)
