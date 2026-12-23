shader_type spatial;
// Đường mòn uốn lượn trong Rừng Dawnlight (v1.03): dải lưới chạy theo đường cong.
// UV.x: ngang đường 0..1, UV.y: mét dọc đường. Mép lởm chởm theo ô pixel, viền đất ẩm, cỏ lấn mép.
render_mode cull_disabled;

uniform sampler2D road_tex : source_color, filter_nearest, repeat_enable;
uniform float road_w = 2.6;
uniform sampler2D junctions : filter_linear, repeat_disable;
uniform vec4 mask_rect = vec4(0.0);
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 grass_col : source_color = vec4(0.36, 0.46, 0.22, 1.0);
uniform float px_per_m = 24.0;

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

#include "res://shaders/forest_shadow.gdshaderinc"
void fragment() {
	vec2 wq = floor(wpos.xz * px_per_m) / px_per_m;
	float across = abs(UV.x - 0.5) * 2.0;
	if (mask_rect.z > 0.0) {
		vec2 m = (wq - mask_rect.xy) / mask_rect.zw;
		across = sqrt(max(0.0, 1.0 - texture(junctions,m).r));
	}
	float edge_n = vnoise(wq * 1.7) * 0.22 + vnoise(wq * 5.3) * 0.10;
	float lim = 0.92 - edge_n;
	if (across > lim) { discard; }
	vec2 tuv = wq / 2.6;
	vec3 c = texture(road_tex, tuv).rgb * tint.rgb;
	// Soft wheel tracks and isolated flecks of pale stone.
	float track = abs(across-0.38-0.042*sin((wq.x+wq.y)*1.4));
	float worn = 1.0-smoothstep(0.02,0.15,track);
	c *= 1.0-0.095*worn+0.055*sin(dot(wq,vec2(0.57,0.87)));
	c = mix(c,vec3(0.62,0.54,0.39),0.35*step(0.972,hash(floor(wq*12.0))));
	float rim = smoothstep(lim - 0.16, lim - 0.02, across);
	c = mix(c, c * 0.72, rim * 0.8);
	float tuft = step(0.62, vnoise(wq * 9.0)) * step(lim - 0.10, across);
	c = mix(c, grass_col.rgb, tuft);
	ALBEDO = c*forest_shadow(wpos.xz);
	ROUGHNESS = 0.95;
	SPECULAR = 0.2;
}
