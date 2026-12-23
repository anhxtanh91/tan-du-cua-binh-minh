shader_type spatial;
// Cây / cỏ dạng sprite trong gió.
// - Cỏ (sway > 0): cả khóm nghiêng quanh gốc.
// - Cây (sway = 0): thân đứng yên; chỉ tán lá và cành (phần trên trunk_y) lay theo gió,
//   dịch theo từng điểm ảnh nên vẫn giữ nét pixel art, phần sát thân lay ít hơn ngọn.
// COLOR = modulate của Sprite3D (cây mờ dần khi che Kael vẫn hoạt động).
render_mode cull_disabled, depth_prepass_alpha, diffuse_lambert, specular_disabled;

uniform sampler2D tex : source_color, filter_nearest;
uniform float sway = 0.0;       // nghiêng cả sprite (chỉ dùng cho cỏ)
uniform float speed = 1.45;
uniform float leaf_px = 0.0;    // độ lay tối đa của tán (điểm ảnh)
uniform float trunk_y = 0.7;    // UV.y bắt đầu phần thân đứng yên (0 = đỉnh, 1 = gốc)
uniform float ripple = 0.0;     // lá gợn lăn tăn theo hàng (điểm ảnh)
uniform vec2 tex_size = vec2(128.0, 256.0);

varying float v_phase;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	v_phase = wp.x * 0.37 + wp.z * 0.23;
	if (sway > 0.0) {
		float hgt = max(VERTEX.y, 0.0);
		float breeze = TIME * speed * 1.7 - v_phase;
		float gust = 0.80 + 0.20 * sin(TIME * 0.88 - v_phase * 0.6);
		float w = gust * (0.82 * sin(breeze) + 0.18 * sin(breeze * 2.35 + wp.z));
		VERTEX.x += w * sway * hgt * (1.0 - UV.y);
	}
}

void fragment() {
	vec2 uv = UV;
	if (leaf_px > 0.0) {
		float row = floor(uv.y * tex_size.y);
		// 0 ở thân, 1 ở ngọn
		float canopy = clamp((trunk_y - uv.y) / 0.28, 0.0, 1.0);
		canopy = smoothstep(0.0, 1.0, canopy);
		float w = sin(TIME * speed + v_phase) * 0.7 + sin(TIME * speed * 2.1 + v_phase * 1.3 + row * 0.05) * 0.3;
		float flutter = sin(TIME * speed * 1.7 + row * 0.9 + v_phase * 3.0) * ripple;
		float shift = floor((w * leaf_px + flutter) * canopy + 0.5);
		uv.x -= shift / tex_size.x;
	}
	vec4 c = texture(tex, uv);
	if (c.a < 0.5) {
		discard;
	}
	ALBEDO = c.rgb * COLOR.rgb;
	ALPHA = COLOR.a;
}
