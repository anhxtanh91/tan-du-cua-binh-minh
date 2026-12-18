shader_type canvas_item;
// Shader trình chiếu cắt cảnh anime HD 60fps:
// - Di chuyển & thu phóng camera (Ken Burns) sub-pixel siêu mượt (không giật theo pixel snap)
// - Ánh sáng động (hào quang nhật thực, tia nắng xiên bình minh, lóe thép thẻ tên KAEL)
// - Rung lắc chấn động, hơi nóng chiến trường nhẹ, viền điện ảnh & chớp sáng chuyển cảnh

uniform float zoom = 1.05;
uniform vec2 pan = vec2(0.0, 0.0);
uniform vec2 shake_uv = vec2(0.0, 0.0);
uniform float time_sec = 0.0;
uniform float heat_amt = 0.0;          // 0..1 hơi nóng chiến trường
uniform vec2 glow_pos = vec2(0.5, 0.2);
uniform vec3 glow_color = vec3(1.0, 0.9, 0.7);
uniform float glow_strength = 0.0;
uniform float gleam_phase = -1.0;      // >= 0: tia sáng lướt chéo (thẻ tên / mũi giáo)
uniform vec2 gleam_center = vec2(0.5, 0.5);
uniform float sunbeam_amt = 0.0;       // 0..1 tia nắng xiên nhẹ (Peacehaven 06:00)
uniform vec4 flash_color = vec4(1.0, 1.0, 1.0, 0.0);
uniform float vignette_amt = 0.32;
uniform float fade_black = 0.0;        // 0 = rõ, 1 = tối đen

void fragment() {
	// Tính UV camera sub-pixel
	vec2 uv = (UV - vec2(0.5)) / max(zoom, 0.5) + vec2(0.5) + pan + shake_uv;

	// Hơi nóng chiến trường nhẹ phía dưới khung hình
	if (heat_amt > 0.001) {
		float h_mask = smoothstep(0.35, 1.0, UV.y);
		float wave_x = sin(uv.y * 42.0 - time_sec * 3.2) * 0.0012 * heat_amt * h_mask;
		float wave_y = cos(uv.x * 30.0 - time_sec * 2.4) * 0.0008 * heat_amt * h_mask;
		uv += vec2(wave_x, wave_y);
	}

	uv = clamp(uv, vec2(0.002), vec2(0.998));
	vec4 col = texture(TEXTURE, uv);

	// 1. Hào quang động (Nhật thực / tia sáng điểm nhấn)
	if (glow_strength > 0.001) {
		vec2 d = (uv - glow_pos) * vec2(1.777, 1.0);
		float dist = length(d);
		float pulse = 0.85 + 0.15 * sin(time_sec * 2.8);
		float ring_m = smoothstep(0.04, 0.12, dist);
		float halo = exp(-dist * 3.8) * glow_strength * pulse * ring_m;
		float rays = pow(max(0.0001, 0.5 + 0.5 * sin(atan(d.y, d.x) * 8.0 + time_sec * 0.4)), 4.0) * exp(-dist * 5.0) * glow_strength * 0.45 * ring_m;
		col.rgb += glow_color * (halo + rays);
	}

	// 2. Tia nắng xiên động cho cảnh bình minh 06:00
	if (sunbeam_amt > 0.001) {
		float diag = UV.x * 1.1 + UV.y * 0.72;
		float beam1 = exp(-pow((diag - 0.92) * 5.2, 2.0));
		float beam2 = exp(-pow((diag - 0.74) * 7.5, 2.0)) * 0.6;
		float shimmer = 0.85 + 0.15 * sin(time_sec * 1.3 + UV.x * 6.0);
		float top_m = 1.0 - smoothstep(0.05, 1.0, UV.y);
		col.rgb += vec3(1.0, 0.91, 0.68) * (beam1 + beam2) * top_m * shimmer * sunbeam_amt * 0.24;
	}

	// 3. Tia sáng lướt chéo qua thép / thẻ tên KAEL
	if (gleam_phase >= 0.0 && gleam_phase <= 1.0) {
		vec2 gd = (uv - gleam_center) * vec2(1.777, 1.0);
		float gdist = length(gd);
		float sweep = (gd.x * 0.7 + gd.y * 0.7) - mix(-0.22, 0.22, gleam_phase);
		float band = exp(-pow(sweep * 32.0, 2.0)) * exp(-gdist * 7.0);
		float star = (exp(-abs(gd.x) * 60.0) * exp(-abs(gd.y) * 12.0) + exp(-abs(gd.y) * 60.0) * exp(-abs(gd.x) * 12.0)) * sin(gleam_phase * 3.14159);
		col.rgb += vec3(1.0, 0.94, 0.76) * (band * 0.95 + star * 0.7);
	}

	// 4. Viền tối điện ảnh dịu
	vec2 vc = UV - vec2(0.5);
	float vig = smoothstep(0.38, 0.88, length(vc * vec2(1.15, 1.05)));
	col.rgb *= 1.0 - vig * vignette_amt;

	// 5. Chớp sáng (đâm giáo / nổ Lumina-Nox)
	col.rgb = mix(col.rgb, flash_color.rgb, clamp(flash_color.a, 0.0, 1.0));

	// 6. Chuyển cảnh đen mượt
	col.rgb *= 1.0 - clamp(fade_black, 0.0, 1.0);

	COLOR = vec4(col.rgb, 1.0);
}
