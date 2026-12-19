shader_type spatial;
// Cây / cỏ dạng sprite đung đưa trong gió: cả sprite nghiêng nhẹ quanh gốc,
// và lá trong tán gợn lăn tăn (lệch UV theo hàng điểm ảnh, vẫn giữ nét pixel).
// COLOR = modulate của Sprite3D (cây mờ dần khi che Kael vẫn hoạt động).
render_mode cull_disabled, depth_prepass_alpha, diffuse_lambert, specular_disabled;

uniform sampler2D tex : source_color, filter_nearest;
uniform float sway = 0.03;      // độ nghiêng của ngọn (theo chiều cao)
uniform float speed = 1.1;
uniform float ripple = 0.004;   // độ gợn của lá (theo bề ngang texture)
uniform float tex_h = 256.0;    // chiều cao texture (px) để lượng tử hoá gợn theo hàng pixel

varying float v_phase;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	v_phase = wp.x * 0.37 + wp.z * 0.23;
	float hgt = max(VERTEX.y, 0.0);
	float w = sin(TIME * speed + v_phase) * 0.75 + sin(TIME * speed * 2.3 + v_phase * 1.7) * 0.25;
	VERTEX.x += w * sway * hgt * (1.0 - UV.y);
}

void fragment() {
	float row = floor(UV.y * tex_h) / tex_h;
	float top = 1.0 - UV.y;
	float du = sin(TIME * speed * 3.1 + row * 60.0 + v_phase * 3.0) * ripple * top * top;
	vec4 c = texture(tex, vec2(UV.x + du, UV.y));
	if (c.a < 0.5) {
		discard;
	}
	ALBEDO = c.rgb * COLOR.rgb;
	ALPHA = COLOR.a;
}
