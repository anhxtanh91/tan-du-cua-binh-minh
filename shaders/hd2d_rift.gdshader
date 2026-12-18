shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, unshaded;

// Animated Abyssal Balance Rift Fissure (deep volcanic chasm + pulsing violet/ember void energy)
uniform sampler2D rift_tex : source_color, filter_nearest;
uniform float pulse_speed = 2.2;
uniform float glow_strength = 1.15;

void fragment() {
	vec4 tex = texture(rift_tex, UV);
	if (tex.a < 0.08) {
		discard;
	}
	// Detect glowing violet/ember crack veins vs dark basalt rock rim
	float mag = max(tex.r - tex.g, 0.0);
	float pulse = 0.72 + 0.28 * sin(TIME * pulse_speed + UV.x * 14.0 - sin(TIME * 1.4 + UV.y * 8.0));
	vec3 col = tex.rgb;
	if (mag > 0.16) {
		// Deep pulsing violet-crimson energy inside the fissure (never flat neon pink!)
		vec3 deep_void = vec3(0.42, 0.10, 0.62);
		vec3 hot_ember = vec3(0.88, 0.34, 0.24);
		float ember_wave = smoothstep(0.62, 0.96, sin(UV.x * 22.0 - TIME * 2.8) * 0.5 + 0.5);
		col = mix(deep_void, hot_ember, ember_wave * 0.55) * pulse * glow_strength;
	} else {
		// Dark basalt crust darkened slightly to blend into arena floor
		col *= 0.85;
	}
	ALBEDO = col;
	ALPHA = tex.a;
}
