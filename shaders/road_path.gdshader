shader_type spatial;
// Đường đất làng (v0.93): texture trải theo chiều dài con đường (vệt bánh xe chạy dọc đường),
// mép đường lởm chởm theo ô pixel, viền đất sẫm + cỏ lấn ở mép, hai đầu bo tròn để nối êm vào quảng trường.
render_mode cull_disabled;

uniform sampler2D road_tex : source_color, filter_nearest, repeat_enable;
uniform float road_len = 10.0;
uniform float road_w = 2.8;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 grass_col : source_color = vec4(0.36, 0.46, 0.22, 1.0);
uniform float px_per_m = 24.0; // độ thô của mép lởm chởm (ô pixel)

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
	// toạ độ mét trong lòng đường, lượng tử theo ô pixel để mép có bậc pixel
	vec2 m = vec2(UV.x * road_len, UV.y * road_w);
	vec2 mq = floor(m * px_per_m) / px_per_m;
	vec2 wq = floor(wpos.xz * px_per_m) / px_per_m;
	float across = abs(mq.y - road_w * 0.5) / (road_w * 0.5);      // 0 giữa đường -> 1 mép
	float end_d = min(mq.x, road_len - mq.x);                         // khoảng cách tới đầu đường (m)
	float cap = clamp(1.0 - end_d / (road_w * 0.5), 0.0, 1.0);        // bo tròn hai đầu
	float d = length(vec2(across, cap));
	float edge_n = vnoise(wq * 1.7) * 0.22 + vnoise(wq * 5.3) * 0.10;
	float lim = 0.86 - edge_n;
	if (d > lim) { discard; }
	vec2 tuv = vec2(m.x / road_w, m.y / road_w);
	vec3 c = texture(road_tex, tuv).rgb * tint.rgb;
	// viền đất sẫm ẩm và cỏ lấn ra sát mép
	float rim = smoothstep(lim - 0.16, lim - 0.02, d);
	c = mix(c, c * 0.72, rim * 0.8);
	float tuft = step(0.62, vnoise(wq * 9.0)) * step(lim - 0.10, d);
	c = mix(c, grass_col.rgb, tuft);
	ALBEDO = c;
	ROUGHNESS = 0.95;
	SPECULAR = 0.2;
}
