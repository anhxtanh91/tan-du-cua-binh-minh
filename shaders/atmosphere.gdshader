shader_type canvas_item;
// Hiệu ứng hậu kỳ tạo chiều sâu không gian HD-2D:
// - Tilt-shift depth-of-field blur nhẹ ở mép trên & dưới màn hình
// - Tia nắng xiên (god rays / light shafts) theo góc mặt trời ban ngày / bình minh / hoàng hôn
// - Bloom nhẹ cho vùng sáng (đèn lồng, lửa trại, nắng) và color grading ấm/lạnh theo thời gian

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear;
uniform float sun_tilt = 0.0;        // -1 (sáng, nắng từ Đông) .. 0 (trưa) .. +1 (chiều, nắng từ Tây)
uniform float daylight = 1.0;        // 1 ban ngày, 0 ban đêm
uniform float dusk_warmth = 0.0;     // 0..1 lúc bình minh/hoàng hôn
uniform float time_sec = 0.0;

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;

	// 1. Tilt-Shift Depth-of-Field Blur nhẹ ở rìa trên/dưới (giữ trung tâm sắc nét 100%)
	float edge_top = 1.0 - smoothstep(0.0, 0.20, uv.y);
	float edge_bot = smoothstep(0.84, 1.0, uv.y);
	float blur_amt = max(edge_top * 0.85, edge_bot * 0.65);

	vec4 col = texture(screen_tex, uv);
	if (blur_amt > 0.01) {
		float r = blur_amt * 1.45;
		vec4 b = col * 0.36;
		b += texture(screen_tex, uv + vec2(px.x * r, 0.0)) * 0.16;
		b += texture(screen_tex, uv + vec2(-px.x * r, 0.0)) * 0.16;
		b += texture(screen_tex, uv + vec2(0.0, px.y * r)) * 0.16;
		b += texture(screen_tex, uv + vec2(0.0, -px.y * r)) * 0.16;
		col = mix(col, b, blur_amt * 0.65);
	}

	// 2. Soft Bloom nhẹ cho nguồn sáng (đèn, lửa, pha lê, ánh nắng)
	vec4 bloom_sum = (
		texture(screen_tex, uv + vec2(px.x * 2.5, px.y * 2.5)) +
		texture(screen_tex, uv + vec2(-px.x * 2.5, px.y * 2.5)) +
		texture(screen_tex, uv + vec2(px.x * 2.5, -px.y * 2.5)) +
		texture(screen_tex, uv + vec2(-px.x * 2.5, -px.y * 2.5))
	) * 0.25;
	float lum = dot(bloom_sum.rgb, vec3(0.299, 0.587, 0.114));
	float bloom_mask = smoothstep(0.68, 0.98, lum);
	col.rgb += bloom_sum.rgb * bloom_mask * (0.14 + 0.10 * (1.0 - daylight));

	// 3. Tia nắng xiên (Light Shafts) ban ngày & hoàng hôn/bình minh
	if (daylight > 0.05) {
		float ray_coord = uv.x * 6.5 - uv.y * (1.8 + sun_tilt * 1.6);
		float ray = pow(max(0.0001, 0.5 + 0.5 * sin(ray_coord * 3.14159 + time_sec * 0.18)), 3.0);
		float ray2 = pow(max(0.0001, 0.5 + 0.5 * sin(ray_coord * 5.2 - time_sec * 0.11 + 1.4)), 4.0);
		float top_fade = 1.0 - smoothstep(0.0, 0.95, uv.y);
		vec3 sun_col = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.72, 0.42), dusk_warmth);
		float ray_strength = (0.045 + 0.06 * dusk_warmth) * daylight;
		col.rgb += sun_col * (ray * 0.65 + ray2 * 0.35) * top_fade * ray_strength;
	}

	// 4. Phân tách chiều sâu khí quyển (sương nhẹ chân trời trên + màu lạnh đêm)
	float night = 1.0 - daylight;
	vec3 mist_col = mix(vec3(0.88, 0.93, 0.86), vec3(0.12, 0.11, 0.24), night);
	col.rgb = mix(col.rgb, mist_col, edge_top * (0.08 + 0.07 * night));

	// 5. Viền tối điện ảnh dịu (subtle depth vignette)
	vec2 d = uv - vec2(0.5);
	float vig = smoothstep(0.45, 0.85, length(d * vec2(1.15, 1.0)));
	col.rgb *= 1.0 - vig * (0.10 + 0.16 * night);

	COLOR = vec4(col.rgb, 1.0);
}
