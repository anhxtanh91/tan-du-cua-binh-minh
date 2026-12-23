shader_type canvas_item;

// Octopath-style HD-2D Tilt-Shift Bokeh DOF + Subtle Warm Bloom + Sunbeam Motes + Vignette
// Tuned for rich contrast & crisp mid-ground (never washes out the cobblestone plaza).

uniform sampler2D SCREEN_TEXTURE : hint_screen_texture, filter_linear;   // không mipmap: WebGL báo framebuffer incomplete và màn hình chỉ còn màu xanh
uniform float forest_depth = 0.0;
uniform float daylight = 1.0;
uniform float focus_y : hint_range(0.15, 0.85) = 0.54;
uniform float focus_band : hint_range(0.05, 0.40) = 0.16;
uniform float dof_strength : hint_range(0.0, 2.0) = 0.92;
uniform float bloom_strength : hint_range(0.0, 1.2) = 0.14;
uniform float bloom_threshold : hint_range(0.4, 1.0) = 0.84;
uniform float vignette_strength : hint_range(0.0, 0.8) = 0.28;
uniform float warmth : hint_range(-0.4, 0.5) = 0.04;
uniform float mote_intensity : hint_range(0.0, 1.0) = 0.35;
uniform vec3 grade_tint : source_color = vec3(1.02, 0.99, 0.94);

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 px = SCREEN_PIXEL_SIZE;

	// Tilt-shift bokeh: razor-sharp around Kael/plaza, creamy bokeh on near parapet & far upper roofs
	float dy = abs(uv.y - focus_y);
	float fg_boost = uv.y > focus_y ? 1.25 : 0.82;
	float coc = smoothstep(focus_band, focus_band + 0.32, dy) * fg_boost * dof_strength;

	vec3 base_col = texture(SCREEN_TEXTURE, uv).rgb;
	vec3 col = base_col;

	// Share the four diagonal samples between soft focus and highlights.
	if (coc > 0.015 || bloom_strength > 0.005) {
		vec2 r = px * (1.6 + 1.8 * coc);
		vec3 a = texture(SCREEN_TEXTURE, clamp(uv + r, vec2(0.002), vec2(0.998))).rgb;
		vec3 b = texture(SCREEN_TEXTURE, clamp(uv - r, vec2(0.002), vec2(0.998))).rgb;
		vec3 c = texture(SCREEN_TEXTURE, clamp(uv + vec2(r.x,-r.y), vec2(0.002), vec2(0.998))).rgb;
		vec3 d = texture(SCREEN_TEXTURE, clamp(uv - vec2(r.x,-r.y), vec2(0.002), vec2(0.998))).rgb;
		vec3 soft = (a+b+c+d)*0.25;
		col = mix(base_col, soft, clamp(coc,0.0,0.82));
		vec3 peak = max(max(a,b),max(c,d));
		float lum = max(peak.r,max(peak.g,peak.b));
		col += peak * smoothstep(bloom_threshold,1.08,lum) * bloom_strength * 0.48;
	}

	// Very subtle diagonal golden sunbeam wash from upper-left
	float sun_diag = 1.0 - smoothstep(0.05, 0.75, uv.x * 0.75 + uv.y * 0.62);
	col += vec3(1.0, 0.86, 0.62) * sun_diag * max(warmth, 0.0) * 0.10;

	// Floating golden dust motes / fireflies
	if (mote_intensity > 0.01) {
		vec2 grid_uv = uv * vec2(22.0, 12.0);
		grid_uv.x -= TIME * 0.16;
		grid_uv.y -= sin(TIME * 0.4 + uv.x * 4.0) * 0.22 + TIME * 0.06;
		vec2 cell = floor(grid_uv);
		vec2 f = fract(grid_uv) - 0.5;
		float rnd = hash21(cell);
		if (rnd > 0.82) {
			vec2 drift = vec2(sin(TIME * 0.9 + rnd * 17.0), cos(TIME * 1.1 + rnd * 23.0)) * 0.20;
			float d = length(f - drift);
			float twinkle = 0.5 + 0.5 * sin(TIME * 2.4 + rnd * 31.0);
			float mote = (1.0-smoothstep(0.01,0.10,d)) * twinkle * mote_intensity;
			col += vec3(1.0, 0.90, 0.64) * mote * 0.45;
		}
	}

	// Rich contrast curve + warm Octopath vignette
	if (forest_depth > 0.001) {
		float luma = dot(col,vec3(0.2126,0.7152,0.0722));
		float shadow = 1.0-smoothstep(0.12,0.58,luma);
		vec3 cool = mix(vec3(0.84,0.97,1.12),vec3(0.83,0.89,1.01),daylight);
		vec3 lit = mix(vec3(0.93,1.02,1.08),vec3(1.04,1.0,0.90),daylight);
		vec3 toned = mix(col,vec3(luma),0.14)*mix(lit,cool,shadow);
		col = mix(col,toned,forest_depth);
	}
	col *= grade_tint;
	col = pow(clamp(col, 0.0, 1.0), vec3(1.04));
	vec2 vc = uv - 0.5;
	float vig = 1.0 - dot(vc * vec2(1.15, 1.32), vc * vec2(1.15, 1.32)) * vignette_strength * 1.65;
	col *= clamp(vig, 0.48, 1.0);

	COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
}
