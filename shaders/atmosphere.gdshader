shader_type canvas_item;
// Hiệu ứng hậu kỳ HD-2D chuẩn Octopath Traveler:
// - 12-tap Tilt-Shift Bokeh Depth-of-Field (mờ sâu hậu cảnh & tiền cảnh, sắc nét tuyệt đối dải giữa)
// - 8-tap Wide Filmic Bloom (tỏa sáng mềm cho dung nham, đèn lồng, phép thuật, tia vàng)
// - Sương khói Volumetric FBM trôi nhiều lớp & tia sáng xiên (God Rays)
// - Bảng màu điện ảnh (Filmic S-Curve Contrast + Deep Vignette)

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear;
uniform float sun_tilt = 0.0;        // -1 (sáng, nắng từ Đông) .. 0 (trưa) .. +1 (chiều, nắng từ Tây)
uniform float daylight = 1.0;        // 1 ban ngày, 0 ban đêm
uniform float dusk_warmth = 0.0;     // 0..1 lúc bình minh/hoàng hôn
uniform float time_sec = 0.0;
uniform float hd2d_prologue = 0.0;   // 1.0 khi đang ở bản đồ Prologue (bật full HD-2D diorama)

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 3; i++) {
		v += a * vnoise(p);
		p = p * 2.05 + vec2(13.7, 7.3);
		a *= 0.5;
	}
	return v;
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;

	// 1. Tilt-Shift Depth-of-Field Bokeh (Octopath HD-2D miniature diorama depth)
	float top_band = mix(0.20, 0.32, hd2d_prologue);
	float bot_band = mix(0.84, 0.72, hd2d_prologue);
	float edge_top = 1.0 - smoothstep(0.0, top_band, uv.y);
	float edge_bot = smoothstep(bot_band, 1.0, uv.y);
	float blur_amt = max(edge_top * mix(0.85, 1.0, hd2d_prologue), edge_bot * mix(0.65, 1.0, hd2d_prologue));

	vec4 col = texture(screen_tex, uv);
	if (blur_amt > 0.01) {
		float max_r = mix(1.8, 5.2, hd2d_prologue);
		float r = blur_amt * max_r;
		// 12-tap disc bokeh (2 rings) cho độ mờ tiền cảnh / hậu cảnh mịn như ống kính máy quay
		vec3 acc = col.rgb * 0.16;
		float r1 = r * 0.55;
		acc += texture(screen_tex, uv + vec2(px.x * r1, 0.0)).rgb * 0.08;
		acc += texture(screen_tex, uv + vec2(-px.x * r1, 0.0)).rgb * 0.08;
		acc += texture(screen_tex, uv + vec2(0.0, px.y * r1)).rgb * 0.08;
		acc += texture(screen_tex, uv + vec2(0.0, -px.y * r1)).rgb * 0.08;
		float d1 = r * 0.72;
		acc += texture(screen_tex, uv + vec2(px.x * d1, px.y * d1)).rgb * 0.07;
		acc += texture(screen_tex, uv + vec2(-px.x * d1, px.y * d1)).rgb * 0.07;
		acc += texture(screen_tex, uv + vec2(px.x * d1, -px.y * d1)).rgb * 0.07;
		acc += texture(screen_tex, uv + vec2(-px.x * d1, -px.y * d1)).rgb * 0.07;
		acc += texture(screen_tex, uv + vec2(px.x * r, 0.0)).rgb * 0.06;
		acc += texture(screen_tex, uv + vec2(-px.x * r, 0.0)).rgb * 0.06;
		acc += texture(screen_tex, uv + vec2(0.0, px.y * r)).rgb * 0.06;
		acc += texture(screen_tex, uv + vec2(0.0, -px.y * r)).rgb * 0.06;
		col.rgb = mix(col.rgb, acc, clamp(blur_amt * mix(0.70, 0.96, hd2d_prologue), 0.0, 1.0));
	}

	// 2. Wide 8-tap Filmic Bloom (tỏa quầng sáng ấm/tím cho dung nham, lửa, tên vàng, Hư Không)
	float b_r1 = mix(2.5, 3.6, hd2d_prologue);
	float b_r2 = mix(4.5, 7.5, hd2d_prologue);
	vec3 b1 = (
		texture(screen_tex, uv + vec2(px.x * b_r1, px.y * b_r1)).rgb +
		texture(screen_tex, uv + vec2(-px.x * b_r1, px.y * b_r1)).rgb +
		texture(screen_tex, uv + vec2(px.x * b_r1, -px.y * b_r1)).rgb +
		texture(screen_tex, uv + vec2(-px.x * b_r1, -px.y * b_r1)).rgb
	) * 0.25;
	vec3 b2 = (
		texture(screen_tex, uv + vec2(px.x * b_r2, 0.0)).rgb +
		texture(screen_tex, uv + vec2(-px.x * b_r2, 0.0)).rgb +
		texture(screen_tex, uv + vec2(0.0, px.y * b_r2)).rgb +
		texture(screen_tex, uv + vec2(0.0, -px.y * b_r2)).rgb
	) * 0.25;
	vec3 bloom_col = b1 * 0.6 + b2 * 0.4;
	float b_lum = dot(bloom_col, vec3(0.299, 0.587, 0.114));
	float b_thresh = mix(0.66, 0.44, hd2d_prologue);
	float bloom_mask = smoothstep(b_thresh, 0.96, b_lum);
	float bloom_str = mix(0.15 + 0.10 * (1.0 - daylight), 0.42, hd2d_prologue);
	col.rgb += bloom_col * bloom_mask * bloom_str;

	// 3. Tia sáng xiên Volumetric (God Rays) — bản đồ thường dùng nắng, Prologue dùng ánh nhật thực đỏ-vàng
	if (daylight > 0.05 || hd2d_prologue > 0.01) {
		float tilt = mix(sun_tilt, -0.45, hd2d_prologue);
		float ray_coord = uv.x * 5.8 - uv.y * (1.7 + tilt * 1.5);
		float ray = pow(max(0.0001, 0.5 + 0.5 * sin(ray_coord * 3.14159 + time_sec * 0.22)), 3.0);
		float ray2 = pow(max(0.0001, 0.5 + 0.5 * sin(ray_coord * 4.9 - time_sec * 0.14 + 1.4)), 4.0);
		float top_fade = 1.0 - smoothstep(0.0, 0.92, uv.y);
		vec3 day_col = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.72, 0.42), dusk_warmth);
		vec3 pro_col = vec3(1.0, 0.62, 0.36);
		vec3 ray_col = mix(day_col, pro_col, hd2d_prologue);
		float ray_str = mix((0.045 + 0.06 * dusk_warmth) * daylight, 0.13, hd2d_prologue);
		col.rgb += ray_col * (ray * 0.65 + ray2 * 0.35) * top_fade * ray_str;
	}

	// 4. Sương khói Volumetric FBM cuộn theo chiều sâu không gian (đặc trưng Octopath HD-2D)
	float night = 1.0 - daylight;
	if (hd2d_prologue > 0.01) {
		float fog1 = fbm(vec2(uv.x * 3.8 + time_sec * 0.045, uv.y * 2.6 - time_sec * 0.03));
		float fog2 = fbm(vec2(uv.x * 6.2 - time_sec * 0.035, uv.y * 4.2 - time_sec * 0.05));
		float fog_n = fog1 * 0.65 + fog2 * 0.35;
		// Sương dày ở chân trời xa (trên) và loang nhẹ ở vực đá phía dưới
		float fog_band = edge_top * 0.42 + edge_bot * 0.26 + 0.08;
		vec3 pro_fog = mix(vec3(0.42, 0.18, 0.20), vec3(0.68, 0.34, 0.22), fog2);
		col.rgb = mix(col.rgb, pro_fog, clamp(fog_n * fog_band * hd2d_prologue, 0.0, 0.48));
	} else {
		vec3 mist_col = mix(vec3(0.88, 0.93, 0.86), vec3(0.12, 0.11, 0.24), night);
		col.rgb = mix(col.rgb, mist_col, edge_top * (0.08 + 0.07 * night));
	}

	// 5. Octopath Filmic Contrast S-Curve + Warm-Dark Color Grading
	if (hd2d_prologue > 0.01) {
		vec3 graded = clamp(col.rgb, 0.0, 1.0);
		// Tăng độ sâu vùng tối và độ rực ấm vùng sáng
		vec3 scurve = graded * graded * (3.0 - 2.0 * graded);
		graded = mix(graded, scurve, 0.32 * hd2d_prologue);
		// Nhấn tông ấm cổ điển (highlight vàng đồng, shadow tím trầm)
		float gl = dot(graded, vec3(0.299, 0.587, 0.114));
		graded += mix(vec3(-0.02, -0.02, 0.025), vec3(0.045, 0.015, -0.02), gl) * hd2d_prologue;
		col.rgb = clamp(graded, 0.0, 1.0);
	}

	// 6. Viền tối điện ảnh đậm kiểu Octopath (Deep Cinematic Vignette)
	vec2 d = uv - vec2(0.5);
	float vig = smoothstep(mix(0.45, 0.34, hd2d_prologue), mix(0.85, 0.78, hd2d_prologue), length(d * vec2(1.12, 1.05)));
	col.rgb *= 1.0 - vig * mix(0.12 + 0.16 * night, 0.48, hd2d_prologue);

	COLOR = vec4(col.rgb, 1.0);
}
