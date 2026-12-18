shader_type canvas_item;

// Octopath-style HD-2D Tilt-Shift Bokeh DOF + Warm Filmic Bloom + Sunbeam Motes + Vignette
// Designed specifically for Godot 4.3 GL Compatibility (WebGL2) over a real 3D scene.

uniform sampler2D SCREEN_TEXTURE : hint_screen_texture, filter_linear_mipmap;
uniform float focus_y : hint_range(0.15, 0.85) = 0.56;
uniform float focus_band : hint_range(0.05, 0.40) = 0.14;
uniform float dof_strength : hint_range(0.0, 2.0) = 1.05;
uniform float bloom_strength : hint_range(0.0, 1.2) = 0.28;
uniform float bloom_threshold : hint_range(0.4, 1.0) = 0.68;
uniform float vignette_strength : hint_range(0.0, 0.8) = 0.30;
uniform float warmth : hint_range(-0.4, 0.5) = 0.14;
uniform float mote_intensity : hint_range(0.0, 1.0) = 0.42;
uniform vec3 grade_tint : source_color = vec3(1.04, 0.99, 0.92);

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;

	// Compute tilt-shift blur weight: sharp at focus_y +/- focus_band, creamy bokeh near top & bottom
	float dy = abs(uv.y - focus_y);
	// Slightly stronger blur on close foreground (bottom) like Octopath camera lens
	float fg_boost = uv.y > focus_y ? 1.35 : 0.95;
	float coc = smoothstep(focus_band, focus_band + 0.30, dy) * fg_boost * dof_strength;

	vec3 base_col = texture(SCREEN_TEXTURE, uv).rgb;
	vec3 col = base_col;

	if (coc > 0.015) {
		float rad = coc * 5.2;
		vec3 acc = base_col * 1.2;
		float wsum = 1.2;
		// 12-tap Vogel-disk bokeh kernel (constant loop for WebGL2)
		for (int i = 0; i < 12; i++) {
			float fi = float(i);
			float ang = fi * 2.39996323;
			float r = sqrt((fi + 0.5) / 12.0) * rad;
			vec2 off = vec2(cos(ang), sin(ang)) * r * px;
			vec3 s = texture(SCREEN_TEXTURE, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
			float lum = dot(s, vec3(0.299, 0.587, 0.114));
			// Highlight bokeh weighting makes lantern orbs & sunlit eaves bloom smoothly
			float bw = 1.0 + smoothstep(0.62, 1.0, lum) * 1.45;
			acc += s * bw;
			wsum += bw;
		}
		col = acc / wsum;
	}

	// Lightweight 8-tap soft warm bloom on bright highlights (lanterns, stained glass, sun edges)
	if (bloom_strength > 0.005) {
		vec3 bloom = vec3(0.0);
		float br = 7.5;
		for (int j = 0; j < 8; j++) {
			float a = float(j) * 0.78539816;
			vec2 off = vec2(cos(a), sin(a)) * br * px;
			vec3 s = texture(SCREEN_TEXTURE, clamp(uv + off, vec2(0.002), vec2(0.998))).rgb;
			float l = max(max(s.r, s.g), s.b);
			float m = smoothstep(bloom_threshold, bloom_threshold + 0.28, l);
			bloom += s * m;
		}
		bloom *= 0.125;
		col += bloom * bloom_strength * vec3(1.08, 0.96, 0.80);
	}

	// Subtle diagonal golden sunbeam wash from upper-left
	float sun_diag = smoothstep(0.85, 0.05, uv.x * 0.72 + uv.y * 0.58);
	col += vec3(1.0, 0.86, 0.60) * sun_diag * max(warmth, 0.0) * 0.18;

	// Floating golden dust motes / fireflies
	if (mote_intensity > 0.01) {
		vec2 grid_uv = uv * vec2(22.0, 12.0);
		grid_uv.x -= TIME * 0.18;
		grid_uv.y -= sin(TIME * 0.4 + uv.x * 4.0) * 0.25 + TIME * 0.07;
		vec2 cell = floor(grid_uv);
		vec2 f = fract(grid_uv) - 0.5;
		float rnd = hash21(cell);
		if (rnd > 0.80) {
			vec2 drift = vec2(sin(TIME * 0.9 + rnd * 17.0), cos(TIME * 1.1 + rnd * 23.0)) * 0.22;
			float d = length(f - drift);
			float twinkle = 0.5 + 0.5 * sin(TIME * 2.4 + rnd * 31.0);
			float mote = smoothstep(0.11, 0.01, d) * twinkle * mote_intensity;
			col += vec3(1.0, 0.90, 0.64) * mote * 0.55;
		}
	}

	// Subtle cinematic color grade + Octopath soft vignette
	col *= grade_tint;
	vec2 vc = uv - 0.5;
	float vig = 1.0 - dot(vc * vec2(1.15, 1.35), vc * vec2(1.15, 1.35)) * vignette_strength * 1.75;
	col *= clamp(vig, 0.45, 1.0);

	COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
}
