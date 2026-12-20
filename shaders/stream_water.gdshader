shader_type spatial;
// Suối/thác trong Rừng Dawnlight (v1.03): nước trong chảy theo UV.y (mét dọc dòng), bọt trắng ở mép và gợn sóng,
// lượng tử màu theo ô pixel cho hợp phong cách HD-2D.
render_mode blend_mix, cull_disabled, depth_draw_opaque, specular_schlick_ggx;

uniform vec4 deep : source_color = vec4(0.13, 0.30, 0.36, 1.0);
uniform vec4 shallow : source_color = vec4(0.38, 0.66, 0.66, 1.0);
uniform vec4 foam_col : source_color = vec4(0.92, 0.97, 0.96, 1.0);
uniform float speed = 0.8;
uniform float px_per_m = 20.0;
uniform float edge_foam = 0.45;
uniform float alpha_mid = 0.86;

varying vec3 wpos;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
	vec2 i = floor(p); vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float t = TIME * speed;
	vec2 q = floor(vec2(UV.x * 3.0, UV.y) * px_per_m) / px_per_m;
	float across = abs(UV.x - 0.5) * 2.0;
	float flow = vnoise(vec2(q.x * 3.0, q.y * 1.2 - t * 2.4)) * 0.6 + vnoise(vec2(q.x * 7.0, q.y * 3.0 - t * 4.0)) * 0.4;
	float streak = step(0.72, flow);
	float bank = smoothstep(0.62, 1.0, across + vnoise(q * 4.0 + vec2(0.0, -t)) * 0.25);
	vec3 c = mix(deep.rgb, shallow.rgb, across * 0.7 + flow * 0.3);
	c = mix(c, foam_col.rgb, max(streak * 0.55, bank * edge_foam));
	c = floor(c * 14.0) / 14.0;
	ALBEDO = c;
	ALPHA = mix(alpha_mid, 0.98, bank);
	ROUGHNESS = 0.12;
	SPECULAR = 0.6;
}
