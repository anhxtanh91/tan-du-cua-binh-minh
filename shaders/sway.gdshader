// Cỏ/hoa/bụi đung đưa theo gió: lệch đỉnh sprite (UV.y = 0) theo sóng sin, pha theo vị trí trong thế giới.
// Fragment dùng cách lấy mẫu "point smooth" giống pixelperfect.gdshader (texture cần filter Linear).
shader_type canvas_item;
uniform float amp = 1.5;      // độ lệch tối đa ở đỉnh (pixel)
uniform float speed = 2.2;

varying vec4 v_modulate;

void vertex() {
	v_modulate = COLOR;
	vec2 wp = MODEL_MATRIX[3].xy;
	float ph = wp.x * 0.045 + wp.y * 0.025;
	// gió thổi theo đợt: sóng lớn chạy ngang bản đồ + rung nhỏ
	float gust = 0.6 + 0.4 * sin(TIME * 0.5 - wp.x * 0.01);
	float w = (sin(TIME * speed + ph) + 0.35 * sin(TIME * speed * 2.7 + ph * 1.9)) * gust;
	VERTEX.x += w * amp * (1.0 - UV.y);
}

vec4 texturePointSmooth(sampler2D smp, vec2 uv, vec2 pixel_size) {
	vec2 ddx = dFdx(uv);
	vec2 ddy = dFdy(uv);
	vec2 lxy = sqrt(ddx * ddx + ddy * ddy);
	vec2 uv_pixels = uv / pixel_size;
	vec2 uv_pixels_floor = round(uv_pixels) - vec2(0.5f);
	vec2 uv_dxy_pixels = uv_pixels - uv_pixels_floor;
	uv_dxy_pixels = clamp((uv_dxy_pixels - vec2(0.5f)) * pixel_size / lxy + vec2(0.5f), 0.0f, 1.0f);
	uv = uv_pixels_floor * pixel_size;
	return textureGrad(smp, uv + uv_dxy_pixels * pixel_size, ddx, ddy);
}

void fragment() {
	COLOR = texturePointSmooth(TEXTURE, UV, TEXTURE_PIXEL_SIZE) * v_modulate;
}
